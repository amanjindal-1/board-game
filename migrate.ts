import { readFileSync } from "node:fs";
import pg from "pg";

if (!process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL before running the migration.");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(
    readFileSync(new URL("./schema.sql", import.meta.url), "utf8"),
  );
} finally {
  await pool.end();
}
