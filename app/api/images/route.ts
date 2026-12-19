import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { json } from "@/lib/http";

export const runtime = "nodejs";

const MAX_BYTES = 1_900_000; // the browser compresses to <= 1.8 MB first (vercel body limit is 4.5 MB)

const isJpeg = (b: Buffer) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const isPng = (b: Buffer) =>
  b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v);

const dim = (v: string | null) => {
  const n = v && /^\d{1,5}$/.test(v) ? Number(v) : NaN;
  return n >= 1 && n <= 10000 ? n : null;
};

// raw image body (content-type image/jpeg or image/png). returns an id to attach to a post.
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return json({ error: "login to add photos" }, 401);
  if (req.headers.get("x-requested-with") !== "xks") return json({ error: "bad request" }, 400);

  const mime = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (mime !== "image/jpeg" && mime !== "image/png") return json({ error: "only jpg and png photos" }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return json({ error: "photo is too big" }, 413);

  try {
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.length === 0) return json({ error: "empty photo" }, 400);
    if (buf.length > MAX_BYTES) return json({ error: "photo is too big" }, 413);
    // the real bytes must match the claimed type
    if ((mime === "image/jpeg" && !isJpeg(buf)) || (mime === "image/png" && !isPng(buf)))
      return json({ error: "this is not a valid jpg/png photo" }, 400);

    const recent = await query<{ n: number }>`
      select count(*)::int as n from images where user_id = ${me.id} and created_at > now() - interval '10 minutes'`;
    if (recent[0].n >= 30) return json({ error: "slow down, try again in a few minutes" }, 429);

    // photos that were never attached to a post are thrown away after 1 hour
    await query`delete from images where post_id is null and created_at < now() - interval '1 hour'`;

    const sp = new URL(req.url).searchParams;
    const width = dim(sp.get("w"));
    const height = dim(sp.get("h"));
    const rows = await query<{ id: string }>`
      insert into images (user_id, mime, width, height, bytes)
      values (${me.id}, ${mime}, ${width}, ${height}, ${buf}) returning id::text as id`;
    return json({ id: rows[0].id, width, height }, 201);
  } catch (e) {
    console.error("upload image failed", e);
    return json({ error: "could not upload photo" }, 500);
  }
}
