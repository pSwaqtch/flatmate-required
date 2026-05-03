import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { listingId } = body;

    if (!listingId) return NextResponse.json({ error: "Missing listingId" }, { status: 400 });

    // Check if bookmarked
    const checkRes = await db.query(
      "SELECT * FROM bookmarks WHERE user_id = $1 AND listing_id = $2",
      [user.id, listingId]
    );

    let isBookmarked = false;
    if (checkRes.rows.length > 0) {
      // Remove bookmark
      await db.query("DELETE FROM bookmarks WHERE user_id = $1 AND listing_id = $2", [user.id, listingId]);
    } else {
      // Add bookmark
      await db.query("INSERT INTO bookmarks (user_id, listing_id) VALUES ($1, $2)", [user.id, listingId]);
      isBookmarked = true;
    }

    return NextResponse.json({ success: true, isBookmarked });
  } catch (error) {
    console.error("Bookmark toggle error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const sql = `
      SELECT l.*, 
             u.full_name as poster_name, 
             u.avatar_url as poster_avatar
      FROM bookmarks b
      JOIN listings l ON b.listing_id = l.id
      JOIN users u ON l.user_id = u.id
      WHERE b.user_id = $1 AND l.is_active = true
      ORDER BY b.created_at DESC
    `;

    const { rows } = await db.query(sql, [user.id]);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Fetch bookmarks error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
