import { query } from "@/lib/db";
import { json } from "@/lib/http";
import { HANDLE_RE } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// public profile: never exposes email / mobile
export async function GET(_req: Request, ctx: { params: Promise<{ handle: string }> }) {
  const { handle } = await ctx.params;
  let h = "";
  try {
    h = decodeURIComponent(handle).replace(/^@/, "").toLowerCase();
  } catch {}
  if (!HANDLE_RE.test(h)) return json({ error: "user not found" }, 404);

  try {
    const rows = await query<{
      handle: string;
      display_name: string;
      bio: string;
      created_at: Date;
      post_count: number;
    }>`
      select u.handle, u.display_name, u.bio, u.created_at,
             (select count(*)::int from posts p where p.user_id = u.id) as post_count
      from users u where u.handle = ${h}`;
    const u = rows[0];
    if (!u) return json({ error: "user not found" }, 404);
    return json({
      user: {
        handle: u.handle,
        displayName: u.display_name,
        bio: u.bio,
        createdAt: new Date(u.created_at).toISOString(),
        postCount: u.post_count,
      },
    });
  } catch (e) {
    console.error("get user failed", e);
    return json({ error: "could not load profile" }, 500);
  }
}
