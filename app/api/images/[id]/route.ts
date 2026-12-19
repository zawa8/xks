import { query } from "@/lib/db";
import { UUID_RE } from "@/lib/posts";

export const runtime = "nodejs";

// only photos that belong to a post are served (public feed). ids are random uuids.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return new Response("not found", { status: 404 });
  try {
    const rows = await query<{ mime: string; bytes: Buffer }>`
      select mime, bytes from images where id = ${id}::uuid and post_id is not null`;
    if (rows.length === 0) return new Response("not found", { status: 404 });
    const body = new Uint8Array(rows[0].bytes);
    return new Response(body, {
      headers: {
        "content-type": rows[0].mime,
        "content-length": String(body.length),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch (e) {
    console.error("get image failed", e);
    return new Response("error", { status: 500 });
  }
}
