import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { query } from "./db";

const secret = () => {
  const s = process.env.OTP_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("OTP_SECRET is not set");
  return "dev-only-secret";
};

const hashCode = (identifier: string, code: string) =>
  createHmac("sha256", secret()).update(`${identifier}:${code}`).digest("hex");

export async function createOtp(
  identifier: string
): Promise<{ code: string } | { error: string; status: number }> {
  await query`delete from otps where created_at < now() - interval '1 day'`;
  const recent = await query<{ n: number; last: Date | null }>`
    select count(*)::int as n, max(created_at) as last from otps
    where identifier = ${identifier} and created_at > now() - interval '10 minutes'`;
  const { n, last } = recent[0];
  if (n >= 3) return { error: "too many codes requested, try again in a few minutes", status: 429 };
  if (last && Date.now() - new Date(last).getTime() < 30_000)
    return { error: "please wait 30 seconds before asking for another code", status: 429 };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await query`insert into otps (identifier, code_hash, expires_at)
    values (${identifier}, ${hashCode(identifier, code)}, now() + interval '10 minutes')`;
  return { code };
}

// true only once per code; 5 wrong tries kills the code
export async function checkOtp(identifier: string, code: string): Promise<boolean> {
  const rows = await query<{ id: string; code_hash: string }>`
    select id, code_hash from otps
    where identifier = ${identifier} and consumed_at is null and expires_at > now()
    order by created_at desc limit 1`;
  const row = rows[0];
  if (!row) return false;
  const bumped = await query`update otps set attempts = attempts + 1 where id = ${row.id} and attempts < 5 returning id`;
  if (bumped.length === 0) return false;

  const a = Buffer.from(row.code_hash, "hex");
  const b = Buffer.from(hashCode(identifier, code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  const done = await query`update otps set consumed_at = now() where id = ${row.id} and consumed_at is null returning id`;
  return done.length === 1;
}
