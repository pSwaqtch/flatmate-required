import { db } from "@/lib/db";

export interface FlatmateProfile {
  id: string;
  user_id: string;
  is_visible: boolean;
  budget_min: number | null;
  budget_max: number | null;
  preferred_areas: string[];
  gender_preference: string;
  move_in_date: string | null;
  room_type: string | null;
  about: string | null;
  share_phone: boolean;
  amenities: string[];
  highlights: string[];
  created_at: string;
  updated_at: string;
  // joined from users
  full_name?: string;
  avatar_url?: string;
  gender?: string;
  year_of_study?: number;
  branch?: string;
}

export const FlatmateService = {
  async getAll(filters: {
    area?: string;
    budget_max?: number;
    gender?: string;
    exclude_user_id?: string;
    viewer_gender?: string;
  } = {}): Promise<FlatmateProfile[]> {
    let sql = `
      SELECT fp.*,
             u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch
      FROM flatmate_profiles fp
      JOIN users u ON u.id = fp.user_id
      WHERE fp.is_visible = true
    `;
    const params: Array<string | number> = [];
    let idx = 1;

    if (filters.area) {
      sql += ` AND EXISTS (
        SELECT 1 FROM unnest(fp.preferred_areas) AS a WHERE a ILIKE $${idx}
      )`;
      params.push(`%${filters.area}%`);
      idx++;
    }

    if (filters.budget_max) {
      sql += ` AND (fp.budget_max IS NULL OR fp.budget_max <= $${idx})`;
      params.push(filters.budget_max);
      idx++;
    }

    if (filters.gender && filters.gender !== "any") {
      sql += ` AND (u.gender = $${idx} OR fp.gender_preference = 'any')`;
      params.push(filters.gender);
      idx++;
    }

    if (filters.exclude_user_id) {
      sql += ` AND fp.user_id != $${idx}`;
      params.push(filters.exclude_user_id);
      idx++;
    }

    if (filters.viewer_gender) {
      // Users only see profiles that match their gender or prefer 'any'
      sql += ` AND (fp.gender_preference = $${idx} OR fp.gender_preference = 'any')`;
      params.push(filters.viewer_gender);
      idx++;
    } else {
      // Guests only see profiles that prefer 'any'
      sql += ` AND fp.gender_preference = 'any'`;
    }

    sql += " ORDER BY fp.updated_at DESC";

    const { rows } = await db.query(sql, params);
    return rows;
  },

  async getByUserId(userId: string): Promise<FlatmateProfile | null> {
    const { rows } = await db.query(
      `SELECT fp.*, u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch
       FROM flatmate_profiles fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.user_id = $1`,
      [userId]
    );
    return rows[0] || null;
  },

  async getById(id: string): Promise<(FlatmateProfile & { phone?: string }) | null> {
    const { rows } = await db.query(
      `SELECT fp.*, u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch, u.phone
       FROM flatmate_profiles fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND fp.is_visible = true`,
      [id]
    );
    return rows[0] || null;
  },

  async upsert(userId: string, data: Partial<FlatmateProfile>): Promise<FlatmateProfile> {
    const {
      is_visible,
      budget_min,
      budget_max,
      preferred_areas,
      gender_preference,
      move_in_date,
      room_type,
      about,
      share_phone,
      amenities,
      highlights,
    } = data;

    try {
      const { rows } = await db.query(`
        INSERT INTO flatmate_profiles
          (user_id, is_visible, budget_min, budget_max, preferred_areas,
           gender_preference, move_in_date, room_type, about, share_phone,
           amenities, highlights)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (user_id) DO UPDATE SET
          is_visible         = EXCLUDED.is_visible,
          budget_min         = EXCLUDED.budget_min,
          budget_max         = EXCLUDED.budget_max,
          preferred_areas    = EXCLUDED.preferred_areas,
          gender_preference  = EXCLUDED.gender_preference,
          move_in_date       = EXCLUDED.move_in_date,
          room_type          = EXCLUDED.room_type,
          about              = EXCLUDED.about,
          share_phone        = EXCLUDED.share_phone,
          amenities          = EXCLUDED.amenities,
          highlights         = EXCLUDED.highlights,
          updated_at         = now()
        RETURNING *
      `, [
        userId,
        is_visible ?? true,
        budget_min ?? null,
        budget_max ?? null,
        preferred_areas ?? [],
        gender_preference ?? "any",
        move_in_date ?? null,
        room_type ?? null,
        about ?? null,
        share_phone ?? true,
        amenities ?? [],
        highlights ?? [],
      ]);
      return rows[0];
    } catch (err) {
      console.error("FlatmateService.upsert error:", err);
      throw err;
    }
  },

  async deleteByUserId(userId: string): Promise<void> {
    await db.query(`DELETE FROM flatmate_profiles WHERE user_id = $1`, [userId]);
  },
};
