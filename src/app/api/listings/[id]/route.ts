import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    const isAuthenticated = !!user;

    const sql = `
      SELECT l.*, 
             u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender,
             CASE WHEN $2 THEN u.phone ELSE NULL END as poster_phone,
             CASE WHEN $2 THEN l.broker_phone ELSE NULL END as broker_phone_visible
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.id = $1 AND l.is_active = true
    `;

    const { rows } = await db.query(sql, [id, isAuthenticated]);

    if (rows.length === 0) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Increment view count async
    db.query("UPDATE listings SET views_count = views_count + 1 WHERE id = $1", [id]).catch(console.error);

    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("GET listing detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check ownership
    const { rows: listingRows } = await db.query("SELECT user_id FROM listings WHERE id = $1", [id]);
    if (listingRows.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (listingRows[0].user_id !== user.id && !user.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const fieldsToUpdate: string[] = [];
    const paramsValues: any[] = [id];

    // Build dynamic update query (simplified for MVP)
    const updateableFields = [
      "title", "description", "location_area", "location_landmark", "is_active",
      "total_rent", "rent_share_per_person", "gender_preference", "move_in_date"
    ];

    for (const field of updateableFields) {
      if (body[field] !== undefined) {
        paramsValues.push(body[field]);
        fieldsToUpdate.push(`${field} = $${paramsValues.length}`);
      }
    }

    if (fieldsToUpdate.length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const sql = `
      UPDATE listings 
      SET ${fieldsToUpdate.join(", ")}, updated_at = now()
      WHERE id = $1
      RETURNING *
    `;

    const { rows } = await db.query(sql, paramsValues);
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("PATCH listing error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { rows } = await db.query("SELECT user_id FROM listings WHERE id = $1", [id]);
    if (rows.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (rows[0].user_id !== user.id && !user.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Soft delete
    await db.query("UPDATE listings SET is_active = false, updated_at = now() WHERE id = $1", [id]);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
