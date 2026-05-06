import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminFromRequest } from "@/lib/admin-auth";

function parseCoords(url: string | null): { lat: number; lng: number } | null {
  if (!url) return null;
  try {
    const q = new URL(url).searchParams.get("q");
    if (q) {
      const [lat, lng] = q.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    }
  } catch { /* ignore */ }
  return null;
}

export async function POST(req: Request) {
  const { response } = await requireAdminFromRequest(req);
  if (response) return response;

  const { rows } = await db.query(
    "SELECT id, location_link FROM listings WHERE location_link IS NOT NULL AND latitude IS NULL"
  );

  let updated = 0;
  for (const row of rows) {
    const coords = parseCoords(row.location_link);
    if (coords) {
      await db.query(
        "UPDATE listings SET latitude = $1, longitude = $2 WHERE id = $3",
        [coords.lat, coords.lng, row.id]
      );
      updated++;
    }
  }

  return NextResponse.json({ total: rows.length, updated });
}
