import { rateLimitIncr } from "@/lib/redis";

const memoryCounters = new Map<string, { count: number; expiresAt: number }>();

function memoryRateLimit(key: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  const existing = memoryCounters.get(key);

  if (!existing || existing.expiresAt <= now) {
    memoryCounters.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
    return true;
  }

  existing.count += 1;
  return existing.count <= limit;
}

export const SecurityService = {
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
    try {
      const count = await rateLimitIncr(key, windowSeconds);
      return count <= limit;
    } catch (error) {
      console.warn("Rate limit using in-memory fallback:", error instanceof Error ? error.message : error);
      return memoryRateLimit(key, limit, windowSeconds);
    }
  },
};
