import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cacheGet, cacheSet } from "@/lib/redis";

const KEY = "listings:map-pins";
const TTL = 60;

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

export async function GET() {
  try {
    const cached = await cacheGet(KEY);
    if (cached) return NextResponse.json(cached);

    const { rows } = await db.query(`
      SELECT id, title, location_area, location_landmark, room_type, size,
             rent_share_per_person, total_rent, gender_preference,
             latitude, longitude, photos
      FROM listings
      WHERE is_active = true
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 50
    `);
    await cacheSet(KEY, TTL, rows);
    return NextResponse.json(rows);
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}
