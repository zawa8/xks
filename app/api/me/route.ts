import { currentUser, endSession, publicUser, type User } from "@/lib/auth";
import { isUniqueViolation, query } from "@/lib/db";
import { LETTERS, SIZES, VARIANTS } from "@/lib/fonts";
import { json, readJson } from "@/lib/http";
import { HANDLE_RE } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const u = await currentUser();
    return json({ user: u ? publicUser(u) : null });
  } catch (e) {
    console.error("me failed", e);
    return json({ user: null }, 500);
  }
}

const pick = (v: unknown, allowed: readonly string[]) =>
  typeof v === "string" && allowed.includes(v) ? v : null;

export async function PATCH(req: Request) {
  const u = await currentUser();
  if (!u) return json({ error: "not logged in" }, 401);
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);

  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : null;
  const bio = typeof body.bio === "string" ? body.bio.trim() : null;
  const handle = typeof body.handle === "string" ? body.handle.trim().toLowerCase() : null;
  if (displayName !== null && displayName.length > 50) return json({ error: "name is too long (max 50)" }, 400);
  if (bio !== null && bio.length > 160) return json({ error: "bio is too long (max 160)" }, 400);
  if (handle !== null && !HANDLE_RE.test(handle))
    return json({ error: "handle: 3-15 chars, a-z 0-9 and _ only" }, 400);

  const fl = pick(body.fontLetter, LETTERS);
  const fs = pick(body.fontSize, SIZES);
  const fv = pick(body.fontVariant, VARIANTS);

  try {
    const rows = await query<User>`
      update users set
        display_name = coalesce(${displayName}, display_name),
        bio = coalesce(${bio}, bio),
        handle = coalesce(${handle}, handle),
        font_letter = coalesce(${fl}, font_letter),
        font_size = coalesce(${fs}, font_size),
        font_variant = coalesce(${fv}, font_variant)
      where id = ${u.id}
      returning id, handle, display_name, bio, email, phone, font_letter, font_size, font_variant`;
    return json({ user: publicUser(rows[0]) });
  } catch (e) {
    if (isUniqueViolation(e)) return json({ error: "handle is taken" }, 409);
    console.error("patch me failed", e);
    return json({ error: "could not save" }, 500);
  }
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (!u) return json({ error: "not logged in" }, 401);
  const body = await readJson(req);
  if (!body || body.confirm !== u.handle) return json({ error: "type your handle to confirm" }, 400);
  await query`delete from users where id = ${u.id}`; // sessions cascade
  await endSession();
  return json({ ok: true });
}
