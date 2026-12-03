// idempotent: creates tables if missing. runs before `next build` (skipped when no database url).
import { readFileSync } from "node:fs";
import pg from "pg";

try { process.loadEnvFile(".env.local"); } catch {}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.warn("[migrate] DATABASE_URL not set, skipping");
  process.exit(0);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  console.log("[migrate] schema ok");
} finally {
  await client.end();
}
