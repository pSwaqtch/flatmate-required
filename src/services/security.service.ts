import { rateLimitIncr } from "@/lib/redis";

export const SecurityService = {
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
    try {
      const count = await rateLimitIncr(key, windowSeconds);
      return count <= limit;
    } catch (error) {
      console.warn("Rate limit skipped:", error instanceof Error ? error.message : error);
      return true;
    }
  },
};
