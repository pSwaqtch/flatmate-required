import { db } from "@/lib/db";
import { cacheDel } from "@/lib/redis";
import { getSupportedUniversityName } from "@/constants";

const FLATMATES_KEY = "flatmates:all";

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
  university?: string | null;
}

type FlatmateProfileRow = FlatmateProfile & {
  email?: string | null;
  phone?: string | null;
};

type FlatmateProfileWithUniversity = FlatmateProfile & {
  phone?: string | null;
};

function attachUniversity(row: FlatmateProfileRow): FlatmateProfileWithUniversity {
  const { email, ...rest } = row;
  return {
    ...rest,
    university: getSupportedUniversityName(email),
  } as FlatmateProfileWithUniversity;
}

export const FlatmateService = {
  async getAll(filters: {
    area?: string;
    budget_max?: number;
    gender?: string;
    exclude_user_id?: string;
    viewer_gender?: string;
    limit?: number;
  } = {}): Promise<FlatmateProfile[]> {
    const where = ["fp.is_visible = true"];
    const values: unknown[] = [];

    const addParam = (value: unknown) => {
      values.push(value);
      return `$${values.length}`;
    };

    if (filters.area) {
      const param = addParam(`%${filters.area}%`);
      where.push(`EXISTS (
        SELECT 1
        FROM unnest(fp.preferred_areas) AS area
        WHERE area ILIKE ${param}
      )`);
    }
    if (filters.budget_max) {
      const param = addParam(filters.budget_max);
      where.push(`(fp.budget_max IS NULL OR fp.budget_max <= ${param})`);
    }
    if (filters.gender && filters.gender !== "any") {
      const param = addParam(filters.gender);
      where.push(`(u.gender = ${param} OR fp.gender_preference = 'any')`);
    }
    if (filters.exclude_user_id) {
      const param = addParam(filters.exclude_user_id);
      where.push(`fp.user_id <> ${param}::uuid`);
    }
    if (filters.viewer_gender) {
      const param = addParam(filters.viewer_gender);
      where.push(`(fp.gender_preference = ${param} OR fp.gender_preference = 'any')`);
    }

    const limit = Math.min(Math.max(filters.limit || 50, 1), 50);
    const limitParam = addParam(limit);

    const { rows } = await db.query(`
      SELECT fp.*,
             u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch, u.email
      FROM flatmate_profiles fp
      JOIN users u ON u.id = fp.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY fp.updated_at DESC
      LIMIT ${limitParam}
    `, values);
    return (rows as FlatmateProfileRow[]).map(attachUniversity);
  },

  async getByUserId(userId: string): Promise<FlatmateProfile | null> {
    const { rows } = await db.query(
      `SELECT fp.*, u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch, u.email
       FROM flatmate_profiles fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.user_id = $1`,
      [userId]
    );
    return rows[0] ? attachUniversity(rows[0] as FlatmateProfileRow) : null;
  },

  async getById(id: string, currentUserId: string | null = null, currentUserIsAdmin = false): Promise<FlatmateProfileWithUniversity | null> {
    const { rows } = await db.query(
      `SELECT fp.*, u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch, u.email, u.phone
       FROM flatmate_profiles fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND (fp.is_visible = true OR fp.user_id = $2::uuid OR $3 = true)`,
      [id, currentUserId, currentUserIsAdmin]
    );
    return rows[0] ? attachUniversity(rows[0] as FlatmateProfileRow) : null;
  },

  async updateById(id: string, data: Partial<FlatmateProfile>): Promise<FlatmateProfile | null> {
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

    const { rows } = await db.query(
      `UPDATE flatmate_profiles SET
         is_visible = $1,
         budget_min = $2,
         budget_max = $3,
         preferred_areas = $4,
         gender_preference = $5,
         move_in_date = $6,
         room_type = $7,
         about = $8,
         share_phone = $9,
         amenities = $10,
         highlights = $11,
         updated_at = now()
       WHERE id = $12
       RETURNING *`,
      [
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
        id,
      ]
    );
    await cacheDel(FLATMATES_KEY);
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
      await cacheDel(FLATMATES_KEY);
      return rows[0];
    } catch (err) {
      console.error("FlatmateService.upsert error:", err);
      throw err;
    }
  },

  async deleteByUserId(userId: string): Promise<void> {
    await db.query(`DELETE FROM flatmate_profiles WHERE user_id = $1`, [userId]);
    await cacheDel(FLATMATES_KEY);
  },
};
