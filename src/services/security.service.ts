import { db } from "@/lib/db";

export const SecurityService = {
  /**
   * Simple database-backed rate limiter.
   * @param key Unique key for rate limiting (e.g., 'user_id:route' or 'ip:route')
   * @param limit Max number of requests allowed in the window
   * @param windowSeconds Window size in seconds
   * @returns true if allowed, false if rate limited
   */
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
    const now = new Date();
    
    // Clean up expired entries occasionally (10% of requests)
    if (Math.random() < 0.1) {
      await db.query("DELETE FROM rate_limits WHERE expire_at < $1", [now]);
    }

    // Try to get existing record
    const { rows } = await db.query(
      "SELECT points, expire_at FROM rate_limits WHERE key = $1",
      [key]
    );

    const record = rows[0];

    if (!record || new Date(record.expire_at) < now) {
      // Create or reset record
      const expireAt = new Date(now.getTime() + windowSeconds * 1000);
      await db.query(
        `INSERT INTO rate_limits (key, points, expire_at) 
         VALUES ($1, 1, $2) 
         ON CONFLICT (key) DO UPDATE SET points = 1, expire_at = $2`,
        [key, expireAt]
      );
      return true;
    }

    if (record.points >= limit) {
      return false;
    }

    // Increment points
    await db.query(
      "UPDATE rate_limits SET points = points + 1 WHERE key = $1",
      [key]
    );
    return true;
  }
};
