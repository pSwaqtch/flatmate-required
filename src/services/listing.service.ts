import { db } from "@/lib/db";
import { cacheGet, cacheSet, cacheDel } from "@/lib/redis";
import { Listing } from "@/types";

const LISTINGS_KEY = "listings:all";
const MAP_PINS_KEY = "listings:map-pins";
const TTL = 60;

function parseCoordsFromUrl(url?: string | null): { lat: number; lng: number } | null {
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

async function fetchAllListings(): Promise<Listing[]> {
  const cached = await cacheGet<Listing[]>(LISTINGS_KEY);
  if (cached) return cached;
  const { rows } = await db.query(`
    SELECT l.*,
           u.full_name as poster_name,
           u.avatar_url as poster_avatar,
           u.gender as poster_gender
    FROM listings l
    JOIN users u ON u.id = l.user_id
    WHERE l.is_active = true
    ORDER BY l.created_at DESC
  `);
  await cacheSet(LISTINGS_KEY, TTL, rows);
  return rows;
}

export const ListingService = {
  async getAll(
    filters: {
      gender?: string;
      budget_max?: number;
      area?: string;
      ac?: boolean;
      veg_only?: boolean;
      room_type?: string;
      exclude_user_id?: string;
    } = {}
  ): Promise<Listing[]> {
    let rows = await fetchAllListings();

    if (filters.gender && filters.gender !== "any") {
      rows = rows.filter((l) => l.gender_preference === filters.gender || l.gender_preference === "any");
    }
    if (filters.budget_max) {
      rows = rows.filter((l) =>
        (l.rent_share_per_person != null && l.rent_share_per_person <= filters.budget_max!) ||
        (l.total_rent != null && l.total_rent <= filters.budget_max!)
      );
    }
    if (filters.area) {
      const area = filters.area.toLowerCase();
      rows = rows.filter((l) => l.location_area?.toLowerCase().includes(area));
    }
    if (filters.ac) {
      rows = rows.filter((l) => Array.isArray(l.amenities) && l.amenities.includes("ac"));
    }
    if (filters.veg_only) {
      rows = rows.filter((l) => Array.isArray(l.highlights) && l.highlights.includes("Veg only"));
    }
    if (filters.room_type) {
      rows = rows.filter((l) => l.room_type === filters.room_type);
    }
    if (filters.exclude_user_id) {
      rows = rows.filter((l) => l.user_id !== filters.exclude_user_id);
    }

    return rows;
  },

  async getById(id: string, currentUserId: string | null = null): Promise<Listing | null> {
    const sql = `
      SELECT l.*,
             u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender,
             EXISTS (
               SELECT 1 FROM bookmarks b
               WHERE b.listing_id = l.id AND b.user_id = $2::uuid
             ) as is_bookmarked
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.id = $1 AND (l.is_active = true OR l.user_id = $2::uuid)
    `;

    const { rows } = await db.query(sql, [id, currentUserId]);
    return rows[0] || null;
  },

  async create(userId: string, data: Partial<Listing> & { location_link?: string }): Promise<Listing> {
    const {
      type, title, description, location_area, location_landmark, location_link,
      gender_preference, total_rent, rent_share_per_person, deposit,
      room_type, furnishing, move_in_date, photos, share_phone,
      amenities, highlights
    } = data;

    const coords = parseCoordsFromUrl(location_link);

    const sql = `
      INSERT INTO listings (
        user_id, type, title, description, location_area, location_landmark, location_link,
        gender_preference, total_rent, rent_share_per_person, deposit,
        room_type, furnishing, move_in_date, photos, share_phone,
        amenities, highlights, latitude, longitude
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *
    `;

    const { rows } = await db.query(sql, [
      userId, type || 'has_flat', title, description, location_area, location_landmark, location_link || null,
      gender_preference || 'any', total_rent || null, rent_share_per_person || null, deposit || null,
      room_type || 'private', furnishing || 'semi_furnished',
      move_in_date || null, photos || [], share_phone ?? true,
      amenities || [], highlights || [],
      coords?.lat ?? null, coords?.lng ?? null,
    ]);

    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return rows[0];
  },

  async update(id: string, userId: string, updates: Partial<Listing>): Promise<Listing | null> {
    const check = await db.query("SELECT id FROM listings WHERE id = $1 AND user_id = $2", [id, userId]);
    if (check.rows.length === 0) throw new Error("Unauthorized or listing not found");

    const setClause: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    const allowedFields: Array<keyof Partial<Listing>> = [
      "type",
      "title",
      "description",
      "location_area",
      "location_landmark",
      "location_link",
      "gender_preference",
      "total_rent",
      "rent_share_per_person",
      "deposit",
      "room_type",
      "furnishing",
      "move_in_date",
      "photos",
      "share_phone",
      "amenities",
      "highlights",
    ];

    for (const key of allowedFields) {
      const value = updates[key];
      if (value === undefined) continue;
      setClause.push(`${key} = $${paramIndex}`);
      values.push(value === "" ? null : value);
      paramIndex++;
    }

    // Auto-update lat/lng when location_link changes
    if ('location_link' in updates) {
      const coords = parseCoordsFromUrl(updates.location_link as string);
      setClause.push(`latitude = $${paramIndex}`, `longitude = $${paramIndex + 1}`);
      values.push(coords?.lat ?? null, coords?.lng ?? null);
      paramIndex += 2;
    }

    if (setClause.length === 0) return null;

    setClause.push(`updated_at = now()`);
    values.push(id);

    const sql = `UPDATE listings SET ${setClause.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const { rows } = await db.query(sql, values);
    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return rows[0];
  },

  async softDelete(id: string, userId: string): Promise<boolean> {
    const res = await db.query(
      "UPDATE listings SET is_active = false, updated_at = now() WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, userId]
    );
    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return res.rowCount !== null && res.rowCount > 0;
  },

  async getByUserId(userId: string): Promise<Listing[]> {
    const sql = `
      SELECT l.*, u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.user_id = $1
      ORDER BY l.created_at DESC
    `;
    const { rows } = await db.query(sql, [userId]);
    return rows;
  },

  async toggleActive(id: string, userId: string, isActive: boolean): Promise<Listing | null> {
    const { rows } = await db.query(
      "UPDATE listings SET is_active = $1, updated_at = now() WHERE id = $2 AND user_id = $3 RETURNING *",
      [isActive, id, userId]
    );
    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return rows[0] || null;
  }
};
