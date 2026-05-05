import { db } from "@/lib/db";
import { cacheGet, cacheSet, cacheDel } from "@/lib/redis";

const FLATMATES_KEY = "flatmates:all";
const TTL = 60;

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

async function fetchAllFlatmates(): Promise<FlatmateProfile[]> {
  const cached = await cacheGet<FlatmateProfile[]>(FLATMATES_KEY);
  if (cached) return cached;
  const { rows } = await db.query(`
    SELECT fp.*,
           u.full_name, u.avatar_url, u.gender, u.year_of_study, u.branch
    FROM flatmate_profiles fp
    JOIN users u ON u.id = fp.user_id
    WHERE fp.is_visible = true
    ORDER BY fp.updated_at DESC
  `);
  await cacheSet(FLATMATES_KEY, TTL, rows);
  return rows;
}

export const FlatmateService = {
  async getAll(filters: {
    area?: string;
    budget_max?: number;
    gender?: string;
    exclude_user_id?: string;
    viewer_gender?: string;
  } = {}): Promise<FlatmateProfile[]> {
    let rows = await fetchAllFlatmates();

    if (filters.area) {
      const area = filters.area.toLowerCase();
      rows = rows.filter((fp) =>
        Array.isArray(fp.preferred_areas) &&
        fp.preferred_areas.some((a) => a.toLowerCase().includes(area))
      );
    }
    if (filters.budget_max) {
      rows = rows.filter((fp) => fp.budget_max == null || fp.budget_max <= filters.budget_max!);
    }
    if (filters.gender && filters.gender !== "any") {
      rows = rows.filter((fp) => fp.gender === filters.gender || fp.gender_preference === "any");
    }
    if (filters.exclude_user_id) {
      rows = rows.filter((fp) => fp.user_id !== filters.exclude_user_id);
    }
    if (filters.viewer_gender) {
      rows = rows.filter((fp) => fp.gender_preference === filters.viewer_gender || fp.gender_preference === "any");
    } else {
      rows = rows.filter((fp) => fp.gender_preference === "any");
    }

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
