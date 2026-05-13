import { PoolClient } from "pg";
import { db } from "@/lib/db";
import { UserProfile } from "@/types";

type DeleteAuditInput = {
  deletion_type: "self_service" | "admin";
  deleted_by_user_id?: string | null;
  deleted_by_firebase_uid?: string | null;
};

type UserProfileUpdate = Partial<Omit<UserProfile, "id" | "firebase_uid" | "email" | "created_at" | "updated_at" | "branch" | "year_of_study">> & {
  branch?: string | null;
  year_of_study?: number | null;
};

async function deleteUserWithAudit(
  whereColumn: "id" | "firebase_uid",
  value: string,
  audit: DeleteAuditInput
): Promise<UserProfile | null> {
  const client: PoolClient = await db.pool.connect();

  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `
        SELECT u.*,
               COUNT(l.id)::int AS listings_count,
               COUNT(l.id) FILTER (WHERE l.is_active = true)::int AS active_listings_count,
               fp.id IS NOT NULL AS had_flatmate_profile,
               COALESCE(fp.is_visible, false) AS flatmate_profile_visible
        FROM users u
        LEFT JOIN listings l ON l.user_id = u.id
        LEFT JOIN flatmate_profiles fp ON fp.user_id = u.id
        WHERE u.${whereColumn} = $1
        GROUP BY u.id, fp.id, fp.is_visible
        LIMIT 1
      `,
      [value]
    );

    const user = rows[0];
    if (!user) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `
        INSERT INTO account_deletion_audit (
          user_id, firebase_uid, email, full_name, phone, deletion_type,
          deleted_by_user_id, deleted_by_firebase_uid, listings_count,
          active_listings_count, had_flatmate_profile, flatmate_profile_visible
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      `,
      [
        user.id,
        user.firebase_uid,
        user.email,
        user.full_name,
        user.phone,
        audit.deletion_type,
        audit.deleted_by_user_id || null,
        audit.deleted_by_firebase_uid || null,
        user.listings_count,
        user.active_listings_count,
        user.had_flatmate_profile,
        user.flatmate_profile_visible,
      ]
    );

    const deleted = await client.query("DELETE FROM users WHERE id = $1 RETURNING *", [user.id]);
    await client.query("COMMIT");
    return deleted.rows[0] || null;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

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

  async deleteByFirebaseUid(
    uid: string,
    audit: DeleteAuditInput = { deletion_type: "self_service" }
  ): Promise<UserProfile | null> {
    return deleteUserWithAudit("firebase_uid", uid, audit);
  },

  async deleteById(id: string, audit: DeleteAuditInput): Promise<UserProfile | null> {
    return deleteUserWithAudit("id", id, audit);
  },

  async createOrUpdate(profileData: Partial<UserProfile> & { firebase_uid: string, email: string, email_verified_flag?: boolean }): Promise<UserProfile> {
    const { firebase_uid, email, full_name, avatar_url, phone, phone_verified, email_verified_flag, gender, year_of_study, branch, bio } = profileData;
    const emailVerifiedAt = email_verified_flag ? new Date().toISOString() : null;

    const { rows } = await db.query(`
      INSERT INTO users (firebase_uid, email, full_name, avatar_url, phone, phone_verified, email_verified, gender, year_of_study, branch, bio)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (email) DO UPDATE SET
        firebase_uid = EXCLUDED.firebase_uid,
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
        phone = COALESCE(EXCLUDED.phone, users.phone),
        phone_verified = COALESCE(EXCLUDED.phone_verified, users.phone_verified),
        email_verified = COALESCE(users.email_verified, EXCLUDED.email_verified),
        gender = COALESCE(EXCLUDED.gender, users.gender),
        year_of_study = COALESCE(EXCLUDED.year_of_study, users.year_of_study),
        branch = COALESCE(EXCLUDED.branch, users.branch),
        bio = COALESCE(EXCLUDED.bio, users.bio),
        updated_at = now()
      RETURNING *
    `, [
      firebase_uid, email, full_name || null, avatar_url || null,
      phone || null, phone_verified || false, emailVerifiedAt,
      gender || null, year_of_study || null, branch || null, bio || null
    ]);
    
    return rows[0];
  },

  async update(id: string, updates: UserProfileUpdate): Promise<UserProfile> {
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
