import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { cacheDel } from "@/lib/redis";
import { FlatmateService } from "@/services/flatmate.service";
import { FlatmateProfileSchema } from "@/lib/validations";

export const preferredRegion = "bom1";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const profile = await FlatmateService.getById(id, null, true);
    if (!profile) return NextResponse.json({ error: "Flatmate profile not found" }, { status: 404 });
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Admin flatmate fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const body = await req.json();

    if (Object.keys(body).length === 1 && typeof body.is_visible === "boolean") {
      const { rows } = await db.query(
        "UPDATE flatmate_profiles SET is_visible = $1, updated_at = now() WHERE id = $2 RETURNING id, is_visible",
        [body.is_visible, id]
      );

      if (!rows[0]) return NextResponse.json({ error: "Flatmate profile not found" }, { status: 404 });

      await cacheDel("flatmates:all");
      return NextResponse.json(rows[0]);
    }

    const validation = FlatmateProfileSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const profile = await FlatmateService.updateById(id, validation.data);
    if (!profile) return NextResponse.json({ error: "Flatmate profile not found" }, { status: 404 });
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Admin flatmate update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const result = await db.query("DELETE FROM flatmate_profiles WHERE id = $1 RETURNING id", [id]);
    if (!result.rows[0]) return NextResponse.json({ error: "Flatmate profile not found" }, { status: 404 });

    await cacheDel("flatmates:all");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin flatmate delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
