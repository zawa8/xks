import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { query } from "./db";

const COOKIE = "xks_session";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export type User = {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  email: string | null;
  phone: string | null;
  font_letter: string;
  font_size: string;
  font_variant: string;
};

export const publicUser = (u: User) => ({
  id: u.id,
  handle: u.handle,
  displayName: u.display_name,
  bio: u.bio,
  email: u.email,
  phone: u.phone,
  font: { letter: u.font_letter, size: u.font_size, variant: u.font_variant },
});

export async function startSession(userId: string, userAgent: string | null) {
  const token = randomBytes(32).toString("base64url");
  await query`insert into sessions (token_hash, user_id, user_agent, expires_at)
    values (${sha(token)}, ${userId}, ${userAgent}, now() + interval '30 days')`;
  const c = await cookies();
  c.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function currentUser(): Promise<User | null> {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await query<User>`
    select u.id, u.handle, u.display_name, u.bio, u.email, u.phone, u.font_letter, u.font_size, u.font_variant
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha(token)} and s.expires_at > now()`;
  return rows[0] ?? null;
}

export async function endSession() {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) await query`delete from sessions where token_hash = ${sha(token)}`;
  c.delete(COOKIE);
}
