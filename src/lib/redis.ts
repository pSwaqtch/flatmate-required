import Redis from "ioredis";

let client: Redis | null = null;
let disabled = false;

const REDIS_TIMEOUT_MS = 750;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("Redis operation timed out")), REDIS_TIMEOUT_MS);
    }),
  ]);
}

function getRedis(): Redis {
  if (!process.env.REDIS_URL || disabled) {
    throw new Error("Redis is not configured");
  }
  if (!client) {
    client = new Redis(process.env.REDIS_URL, {
      connectTimeout: REDIS_TIMEOUT_MS,
      enableOfflineQueue: false,
      enableReadyCheck: false,
      lazyConnect: true,
      maxRetriesPerRequest: 0,
    });
    client.on("error", (err) => {
      disabled = true;
      console.error("Redis disabled after connection error:", err.message);
      client?.disconnect();
      client = null;
    });
  }
  return client;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const val = await withTimeout(getRedis().get(key));
    return val ? (JSON.parse(val) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, ttlSeconds: number, value: unknown): Promise<void> {
  try {
    await withTimeout(getRedis().setex(key, ttlSeconds, JSON.stringify(value)));
  } catch { /* non-fatal */ }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  try {
    await withTimeout(getRedis().del(...keys));
  } catch { /* non-fatal */ }
}

export async function rateLimitIncr(key: string, windowSeconds: number): Promise<number> {
  const redis = getRedis();
  const count = await withTimeout(redis.incr(key));
  if (count === 1) await withTimeout(redis.expire(key, windowSeconds));
  return count;
}
