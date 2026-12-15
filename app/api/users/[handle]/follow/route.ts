import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { json } from "@/lib/http";
import { HANDLE_RE } from "@/lib/validate";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ handle: string }> };

async function setFollow(ctx: Ctx, follow: boolean) {
  const me = await currentUser();
  if (!me) return json({ error: "login to follow" }, 401);

  const { handle } = await ctx.params;
  let h = "";
  try {
    h = decodeURIComponent(handle).replace(/^@/, "").toLowerCase();
  } catch {}
  if (!HANDLE_RE.test(h)) return json({ error: "user not found" }, 404);

  try {
    const target = (await query<{ id: string }>`select id from users where handle = ${h}`)[0];
    if (!target) return json({ error: "user not found" }, 404);
    if (target.id === me.id) return json({ error: "you cannot follow yourself" }, 400);

    if (follow)
      await query`insert into follows (follower_id, followee_id) values (${me.id}, ${target.id}) on conflict do nothing`;
    else await query`delete from follows where follower_id = ${me.id} and followee_id = ${target.id}`;

    const c = await query<{ n: number }>`select count(*)::int as n from follows where followee_id = ${target.id}`;
    return json({ following: follow, followerCount: c[0].n });
  } catch (e) {
    console.error("follow failed", e);
    return json({ error: "something went wrong, try again" }, 500);
  }
}

export const POST = (_req: Request, ctx: Ctx) => setFollow(ctx, true);
export const DELETE = (_req: Request, ctx: Ctx) => setFollow(ctx, false);
