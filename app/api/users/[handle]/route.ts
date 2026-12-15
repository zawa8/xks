import { currentUser } from "@/lib/auth";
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
    const me = await currentUser();
    const rows = await query<{
      id: string;
      handle: string;
      display_name: string;
      bio: string;
      created_at: Date;
      post_count: number;
      follower_count: number;
      following_count: number;
    }>`
      select u.id, u.handle, u.display_name, u.bio, u.created_at,
             (select count(*)::int from posts p where p.user_id = u.id) as post_count,
             (select count(*)::int from follows f where f.followee_id = u.id) as follower_count,
             (select count(*)::int from follows f where f.follower_id = u.id) as following_count
      from users u where u.handle = ${h}`;
    const u = rows[0];
    if (!u) return json({ error: "user not found" }, 404);
    let following = false;
    if (me && me.id !== u.id) {
      const f = await query`select 1 from follows where follower_id = ${me.id} and followee_id = ${u.id}`;
      following = f.length > 0;
    }
    return json({
      user: {
        handle: u.handle,
        displayName: u.display_name,
        bio: u.bio,
        createdAt: new Date(u.created_at).toISOString(),
        postCount: u.post_count,
        followerCount: u.follower_count,
        followingCount: u.following_count,
        following,
      },
    });
  } catch (e) {
    console.error("get user failed", e);
    return json({ error: "could not load profile" }, 500);
  }
}
