import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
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
