import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { cacheDel } from "@/lib/redis";

export const preferredRegion = "bom1";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user: adminUser, response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const body = await req.json();
    const updates: string[] = [];
    const values: unknown[] = [];

    const addUpdate = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (typeof body.is_banned === "boolean") {
      if (id === adminUser.id && body.is_banned) {
        return NextResponse.json({ error: "You cannot ban your own admin account" }, { status: 400 });
      }
      addUpdate("is_banned", body.is_banned);
    }

    if (typeof body.is_admin === "boolean") {
      if (id === adminUser.id && !body.is_admin) {
        return NextResponse.json({ error: "You cannot remove your own admin access" }, { status: 400 });
      }
      addUpdate("is_admin", body.is_admin);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No supported fields to update" }, { status: 400 });
    }

    updates.push("updated_at = now()");
    values.push(id);

    const { rows } = await db.query(
      `UPDATE users SET ${updates.join(", ")} WHERE id = $${values.length} RETURNING id, is_banned, is_admin`,
      values
    );

    if (!rows[0]) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (rows[0].is_banned) {
      await db.query("UPDATE listings SET is_active = false, updated_at = now() WHERE user_id = $1", [id]);
      await db.query("UPDATE flatmate_profiles SET is_visible = false, updated_at = now() WHERE user_id = $1", [id]);
      await cacheDel("listings:all", "listings:map-pins", "flatmates:all");
    }

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("Admin user update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
