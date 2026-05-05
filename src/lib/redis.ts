import Redis from "ioredis";

let client: Redis | null = null;

function getRedis(): Redis {
  if (!client) {
    client = new Redis(process.env.REDIS_URL!, { lazyConnect: false, enableReadyCheck: false });
    client.on("error", (err) => console.error("Redis error:", err));
  }
  return client;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const val = await getRedis().get(key);
    return val ? (JSON.parse(val) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, ttlSeconds: number, value: unknown): Promise<void> {
  try {
    await getRedis().setex(key, ttlSeconds, JSON.stringify(value));
  } catch { /* non-fatal */ }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  try {
    await getRedis().del(...keys);
  } catch { /* non-fatal */ }
}

export async function rateLimitIncr(key: string, windowSeconds: number): Promise<number> {
  const redis = getRedis();
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, windowSeconds);
  return count;
}
