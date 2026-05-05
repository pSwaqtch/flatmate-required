import { rateLimitIncr } from "@/lib/redis";

export const SecurityService = {
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
    const count = await rateLimitIncr(key, windowSeconds);
    return count <= limit;
  },
};
