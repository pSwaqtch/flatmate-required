import { db } from "@/lib/db";
import { Listing } from "@/types";

export const ListingService = {
  /**
   * Fetches all active listings based on provided filters.
   * Joins with the users table to get poster details.
   */
  async getAll(filters: any = {}): Promise<Listing[]> {
    let sql = `
      SELECT l.*, 
             u.full_name as poster_name, 
             u.avatar_url as poster_avatar,
             u.gender as poster_gender
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.is_active = true
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.gender && filters.gender !== 'any') {
      sql += ` AND l.gender_preference IN ($${paramIndex}, 'any')`;
      params.push(filters.gender);
      paramIndex++;
    }

    if (filters.budget_max) {
      sql += ` AND (l.rent_share_per_person <= $${paramIndex} OR l.total_rent <= $${paramIndex})`;
      params.push(filters.budget_max);
      paramIndex++;
    }

    if (filters.area) {
      sql += ` AND l.location_area ILIKE $${paramIndex}`;
      params.push(`%${filters.area}%`);
      paramIndex++;
    }

    if (filters.ac) {
      sql += ` AND l.has_ac = $${paramIndex}`;
      params.push(filters.ac);
      paramIndex++;
    }

    if (filters.exclude_user_id) {
      sql += ` AND l.user_id != $${paramIndex}`;
      params.push(filters.exclude_user_id);
      paramIndex++;
    }

    sql += " ORDER BY l.created_at DESC";

    const { rows } = await db.query(sql, params);
    return rows;
  },

  async getById(id: string, currentUserId: string | null = null, isAuthenticated = false): Promise<Listing | null> {
    const sql = `
      SELECT l.*, 
             u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender,
             CASE WHEN $2 THEN u.phone ELSE NULL END as poster_phone,
             CASE WHEN $2 THEN l.broker_phone ELSE NULL END as broker_phone_visible,
             EXISTS (
               SELECT 1 FROM bookmarks b 
               WHERE b.listing_id = l.id AND b.user_id = $3
             ) as is_bookmarked
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE l.id = $1 AND l.is_active = true
    `;

    const { rows } = await db.query(sql, [id, isAuthenticated, currentUserId]);
    return rows[0] || null;
  },

  /**
   * Creates a new listing for a user.
   * Note: The route should verify that the user doesn't already have an active listing.
   */
  async create(userId: string, data: Partial<Listing> & { location_link?: string }): Promise<Listing> {
    const { 
      type, title, description, location_area, location_landmark, location_link,
      gender_preference, total_rent, rent_share_per_person, deposit, 
      room_type, has_ac, veg_only, furnishing, move_in_date, photos 
    } = data as any;

    const sql = `
      INSERT INTO listings (
        user_id, type, title, description, location_area, location_landmark, location_link,
        gender_preference, total_rent, rent_share_per_person, deposit,
        room_type, has_ac, veg_only, furnishing, move_in_date, photos
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `;

    const { rows } = await db.query(sql, [
      userId, type || 'has_flat', title, description, location_area, location_landmark, location_link || null,
      gender_preference || 'any', total_rent || null, rent_share_per_person || null, deposit || null,
      room_type || 'private', has_ac || false, veg_only || false, furnishing || 'semi_furnished', 
      move_in_date || null, photos || []
    ]);

    return rows[0];
  },

  /**
   * Updates an existing listing with IDOR protection.
   * Verifies that the userId matches the owner of the listing before updating.
   */
  async update(id: string, userId: string, updates: Partial<Listing>): Promise<Listing | null> {
    // Verify ownership
    const check = await db.query("SELECT id FROM listings WHERE id = $1 AND user_id = $2", [id, userId]);
    if (check.rows.length === 0) throw new Error("Unauthorized or listing not found");

    const setClause = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (key !== 'id' && key !== 'user_id' && key !== 'created_at') {
        setClause.push(`${key} = $${paramIndex}`);
        // Handle empty strings for numeric values
        if (value === "") {
          values.push(null);
        } else {
          values.push(value);
        }
        paramIndex++;
      }
    }

    if (setClause.length === 0) return null;

    setClause.push(`updated_at = now()`);
    values.push(id);

    const sql = `
      UPDATE listings 
      SET ${setClause.join(', ')} 
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const { rows } = await db.query(sql, values);
    return rows[0];
  },

  /**
   * Deactivates a listing (soft delete).
   * Verifies ownership before performing the update.
   */
  async softDelete(id: string, userId: string): Promise<boolean> {
    const res = await db.query(
      "UPDATE listings SET is_active = false, updated_at = now() WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, userId]
    );
    return res.rowCount !== null && res.rowCount > 0;
  },
  
  async getByUserId(userId: string): Promise<Listing[]> {
    const sql = `
      SELECT l.*, 
             u.full_name as poster_name, 
             u.avatar_url as poster_avatar,
             u.gender as poster_gender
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
    return rows[0] || null;
  }
};
