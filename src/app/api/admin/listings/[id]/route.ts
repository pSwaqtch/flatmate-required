import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { cacheDel } from "@/lib/redis";

export const preferredRegion = "bom1";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const body = await req.json();

    if (typeof body.is_active !== "boolean") {
      return NextResponse.json({ error: "is_active must be a boolean" }, { status: 400 });
    }

    const { rows } = await db.query(
      "UPDATE listings SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id, is_active",
      [body.is_active, id]
    );

    if (!rows[0]) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    await cacheDel("listings:all", "listings:map-pins");
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("Admin listing update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  try {
    const { id } = await params;
    const result = await db.query("DELETE FROM listings WHERE id = $1 RETURNING id", [id]);
    if (!result.rows[0]) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    await cacheDel("listings:all", "listings:map-pins");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin listing delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
