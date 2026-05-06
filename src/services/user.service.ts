import { db } from "@/lib/db";
import { UserProfile } from "@/types";

export const UserService = {
  async getByFirebaseUid(uid: string): Promise<UserProfile | null> {
    const { rows } = await db.query(
      "SELECT * FROM users WHERE firebase_uid = $1",
      [uid]
    );
    return rows[0] || null;
  },

  async getById(id: string): Promise<UserProfile | null> {
    const { rows } = await db.query(
      "SELECT * FROM users WHERE id = $1",
      [id]
    );
    return rows[0] || null;
  },

  async deleteByFirebaseUid(uid: string): Promise<UserProfile | null> {
    const { rows } = await db.query(
      "DELETE FROM users WHERE firebase_uid = $1 RETURNING *",
      [uid]
    );
    return rows[0] || null;
  },

  async createOrUpdate(profileData: Partial<UserProfile> & { firebase_uid: string, email: string }): Promise<UserProfile> {
    const { firebase_uid, email, full_name, avatar_url, phone, phone_verified, gender, year_of_study, branch, bio } = profileData;
    
    const { rows } = await db.query(`
      INSERT INTO users (firebase_uid, email, full_name, avatar_url, phone, phone_verified, gender, year_of_study, branch, bio)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (email) DO UPDATE SET
        firebase_uid = COALESCE(users.firebase_uid, EXCLUDED.firebase_uid),
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
        phone = COALESCE(EXCLUDED.phone, users.phone),
        phone_verified = COALESCE(EXCLUDED.phone_verified, users.phone_verified),
        gender = COALESCE(EXCLUDED.gender, users.gender),
        year_of_study = COALESCE(EXCLUDED.year_of_study, users.year_of_study),
        branch = COALESCE(EXCLUDED.branch, users.branch),
        bio = COALESCE(EXCLUDED.bio, users.bio),
        updated_at = now()
      RETURNING *
    `, [
      firebase_uid, email, full_name || null, avatar_url || null, 
      phone || null, phone_verified || false, gender || null, 
      year_of_study || null, branch || null, bio || null
    ]);
    
    return rows[0];
  },

  async update(id: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const setClause = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (key !== 'id' && key !== 'firebase_uid' && key !== 'email') {
        setClause.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    if (setClause.length === 0) {
      throw new Error("No fields to update");
    }

    setClause.push(`updated_at = now()`);
    values.push(id);

    const sql = `
      UPDATE users 
      SET ${setClause.join(', ')} 
      WHERE id = $${paramIndex} 
      RETURNING *
    `;

    const { rows } = await db.query(sql, values);
    return rows[0];
  }
};
