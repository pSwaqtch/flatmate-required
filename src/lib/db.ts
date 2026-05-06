import { Pool } from "pg";

function getSslConfig() {
  if (process.env.DATABASE_SSL === "disable") return false;
  if (process.env.DATABASE_CA_CERT) {
    return {
      ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n"),
      rejectUnauthorized: true,
    };
  }
  if (process.env.NODE_ENV === "production") {
    return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" };
  }
  return false;
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: getSslConfig(),
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 30000,
  max: 5,
  query_timeout: 5000,
  statement_timeout: 5000,
});

export const db = {
  query: (text: string, params?: unknown[]) => pool.query(text, params),
  pool,
};
