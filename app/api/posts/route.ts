import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { json, readJson, str } from "@/lib/http";
import { MAX_POST, publicPost, type PostRow } from "@/lib/posts";
import { HANDLE_RE } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE = 20;

// public feed, newest first. ?before=<id> for the next page
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const before = sp.get("before");
    const b = before && /^\d{1,18}$/.test(before) ? before : null;
    // optional: only posts of one user (profile page)
    const hRaw = sp.get("handle");
    const h = hRaw ? hRaw.replace(/^@/, "").toLowerCase() : null;
    if (h !== null && !HANDLE_RE.test(h)) return json({ posts: [], nextCursor: null });
    const me = await currentUser();
    // optional: ?feed=following -> posts of people i follow (and my own)
    const fu = sp.get("feed") === "following" ? me?.id ?? null : null;
    if (sp.get("feed") === "following" && !me) return json({ error: "login to see following" }, 401);
    const rows = await query<PostRow>`
      select p.id::text as id, p.body, p.created_at, p.user_id, u.handle, u.display_name
      from posts p join users u on u.id = p.user_id
      where (${b}::bigint is null or p.id < ${b}::bigint)
        and (${h}::text is null or u.handle = ${h}::text)
        and (${fu}::uuid is null or p.user_id = ${fu}::uuid
             or exists (select 1 from follows f where f.follower_id = ${fu}::uuid and f.followee_id = p.user_id))
      order by p.id desc limit ${PAGE + 1}`;
    const more = rows.length > PAGE;
    const page = rows.slice(0, PAGE);
    return json({
      posts: page.map((p) => publicPost(p, me?.id ?? null)),
      nextCursor: more ? page[page.length - 1].id : null,
    });
  } catch (e) {
    console.error("get posts failed", e);
    return json({ error: "could not load posts" }, 500);
  }
}

export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return json({ error: "login to post" }, 401);
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);
  const text = str(body.text).trim();
  if (!text) return json({ error: "write something first" }, 400);
  if (text.length > MAX_POST) return json({ error: `too long (max ${MAX_POST})` }, 400);

  try {
    const recent = await query<{ n: number }>`
      select count(*)::int as n from posts
      where user_id = ${me.id} and created_at > now() - interval '10 minutes'`;
    if (recent[0].n >= 20) return json({ error: "slow down, try again in a few minutes" }, 429);

    const rows = await query<{ id: string; created_at: Date }>`
      insert into posts (user_id, body) values (${me.id}, ${text}) returning id::text as id, created_at`;
    const post = publicPost(
      { id: rows[0].id, body: text, created_at: rows[0].created_at, user_id: me.id, handle: me.handle, display_name: me.display_name },
      me.id
    );
    return json({ post }, 201);
  } catch (e) {
    console.error("create post failed", e);
    return json({ error: "could not post" }, 500);
  }
}
