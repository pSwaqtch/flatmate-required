import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await db.query(`
      SELECT id, title, location_area, location_landmark,
             rent_share_per_person, total_rent, gender_preference,
             latitude, longitude, photos
      FROM listings
      WHERE is_active = true
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 200
    `);
    return NextResponse.json(rows);
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}
