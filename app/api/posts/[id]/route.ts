import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me) return json({ error: "not logged in" }, 401);
  const { id } = await ctx.params;
  if (!/^\d{1,18}$/.test(id)) return json({ error: "bad request" }, 400);
  const rows = await query`delete from posts where id = ${id}::bigint and user_id = ${me.id} returning id`;
  if (rows.length === 0) return json({ error: "not found" }, 404);
  return json({ ok: true });
}
