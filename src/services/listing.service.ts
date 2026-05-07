import { db } from "@/lib/db";
import { cacheDel } from "@/lib/redis";
import { Listing } from "@/types";

const MAP_PINS_KEY = "listings:map-pins";
const LISTINGS_KEY = "listings:all";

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

export const ListingService = {
  async getAll(
    filters: {
      gender?: string;
      budget_max?: number;
      area?: string;
      ac?: boolean;
      veg_only?: boolean;
      room_type?: string;
      size?: string;
      exclude_user_id?: string;
      limit?: number;
    } = {}
  ): Promise<Listing[]> {
    const where = ["l.is_active = true"];
    const values: unknown[] = [];

    const addParam = (value: unknown) => {
      values.push(value);
      return `$${values.length}`;
    };

    if (filters.gender && filters.gender !== "any") {
      const param = addParam(filters.gender);
      where.push(`(l.gender_preference::text = ${param} OR l.gender_preference = 'any')`);
    }
    if (filters.budget_max) {
      const param = addParam(filters.budget_max);
      where.push(`(
        (l.rent_share_per_person IS NOT NULL AND l.rent_share_per_person <= ${param}) OR
        (l.total_rent IS NOT NULL AND l.total_rent <= ${param})
      )`);
    }
    if (filters.area) {
      const param = addParam(`%${filters.area}%`);
      where.push(`l.location_area ILIKE ${param}`);
    }
    if (filters.ac) {
      where.push(`l.amenities @> ARRAY['ac']::text[]`);
    }
    if (filters.veg_only) {
      where.push(`l.highlights @> ARRAY['Veg only']::text[]`);
    }
    if (filters.room_type) {
      const param = addParam(filters.room_type);
      where.push(`l.room_type::text = ${param}`);
    }
    if (filters.size) {
      const param = addParam(filters.size);
      where.push(`l.size::text = ${param}`);
    }
    if (filters.exclude_user_id) {
      const param = addParam(filters.exclude_user_id);
      where.push(`l.user_id <> ${param}::uuid`);
    }

    const limit = Math.min(Math.max(filters.limit || 50, 1), 50);
    const limitParam = addParam(limit);

    const { rows } = await db.query(`
      SELECT l.*,
             u.full_name as poster_name,
             u.avatar_url as poster_avatar,
             u.gender as poster_gender
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY l.created_at DESC
      LIMIT ${limitParam}
    `, values);
    return rows;
  },

  async getById(id: string, currentUserId: string | null = null, currentUserIsAdmin = false): Promise<Listing | null> {
    const sql = `
      SELECT l.*,
             u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender,
             EXISTS (
               SELECT 1 FROM bookmarks b
               WHERE b.listing_id = l.id AND b.user_id = $2::uuid
             ) as is_bookmarked
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.id = $1 AND (l.is_active = true OR l.user_id = $2::uuid OR $3 = true)
    `;

    const { rows } = await db.query(sql, [id, currentUserId, currentUserIsAdmin]);
    return rows[0] || null;
  },

  async create(userId: string, data: Partial<Listing> & { location_link?: string }): Promise<Listing> {
    const {
      type, title, description, location_area, location_landmark, location_link,
      gender_preference, total_rent, rent_share_per_person, size, deposit,
      room_type, furnishing, move_in_date, photos, share_phone,
      amenities, highlights
    } = data;

    const coords = parseCoordsFromUrl(location_link);

    const sql = `
      INSERT INTO listings (
        user_id, type, title, description, location_area, location_landmark, location_link,
        gender_preference, total_rent, rent_share_per_person, size, deposit,
        room_type, furnishing, move_in_date, photos, share_phone,
        amenities, highlights, latitude, longitude
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
      RETURNING *
    `;

    const { rows } = await db.query(sql, [
      userId, type || 'has_flat', title, description, location_area, location_landmark, location_link || null,
      gender_preference || 'any', total_rent || null, rent_share_per_person || null, size || null, deposit || null,
      room_type || 'private', furnishing || 'semi_furnished',
      move_in_date || null, photos || [], share_phone ?? true,
      amenities || [], highlights || [],
      coords?.lat ?? null, coords?.lng ?? null,
    ]);

    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return rows[0];
  },

  async update(id: string, userId: string, updates: Partial<Listing>, canEditAny = false): Promise<Listing | null> {
    const check = await db.query("SELECT id FROM listings WHERE id = $1 AND (user_id = $2 OR $3 = true)", [id, userId, canEditAny]);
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
      "size",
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

  async deleteById(id: string, userId: string): Promise<boolean> {
    const res = await db.query(
      "DELETE FROM listings WHERE id = $1 AND user_id = $2 RETURNING id",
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

  async toggleActive(id: string, userId: string, isActive: boolean, canEditAny = false): Promise<Listing | null> {
    const { rows } = await db.query(
      "UPDATE listings SET is_active = $1, updated_at = now() WHERE id = $2 AND (user_id = $3 OR $4 = true) RETURNING *",
      [isActive, id, userId, canEditAny]
    );
    await cacheDel(LISTINGS_KEY, MAP_PINS_KEY);
    return rows[0] || null;
  }
};
