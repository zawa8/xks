import { randomInt } from "node:crypto";
import { currentUser, startSession } from "@/lib/auth";
import { isUniqueViolation, query } from "@/lib/db";
import { json, readJson, str } from "@/lib/http";
import { checkOtp } from "@/lib/otp";
import { normalize } from "@/lib/validate";

export const runtime = "nodejs";

const findByIdentifier = async (kind: "email" | "phone", id: string) =>
  kind === "email"
    ? query<{ id: string }>`select id from users where email = ${id}`
    : query<{ id: string }>`select id from users where phone = ${id}`;

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);
  const kind = body.kind;
  if (kind !== "email" && kind !== "phone") return json({ error: "bad request" }, 400);
  const id = normalize(kind, str(body.value));
  const code = str(body.code).trim();
  if (!id || !/^\d{6}$/.test(code)) return json({ error: "enter the 6 digit code" }, 400);

  try {
    if (!(await checkOtp(id, code))) return json({ error: "wrong or expired code" }, 400);

    const me = await currentUser();
    const existing = (await findByIdentifier(kind, id))[0];

    // logged in: link this email/mobile to the current account
    if (me) {
      if (existing && existing.id !== me.id) return json({ error: "already used by another account" }, 409);
      if (kind === "email") await query`update users set email = ${id} where id = ${me.id}`;
      else await query`update users set phone = ${id} where id = ${me.id}`;
      return json({ ok: true, linked: true });
    }

    // logged out: login, or register when unknown
    let userId = existing?.id;
    let isNew = false;
    for (let i = 0; !userId && i < 5; i++) {
      const handle = "user" + String(randomInt(0, 100_000_000)).padStart(8, "0");
      try {
        const rows =
          kind === "email"
            ? await query<{ id: string }>`insert into users (handle, email) values (${handle}, ${id}) returning id`
            : await query<{ id: string }>`insert into users (handle, phone) values (${handle}, ${id}) returning id`;
        userId = rows[0].id;
        isNew = true;
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        userId = (await findByIdentifier(kind, id))[0]?.id; // raced with another register
      }
    }
    if (!userId) throw new Error("could not create user");
    await startSession(userId, req.headers.get("user-agent"));
    return json({ ok: true, isNew });
  } catch (e) {
    console.error("verify-otp failed", e);
    return json({ error: "something went wrong, try again" }, 500);
  }
}
