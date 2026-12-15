import { randomInt } from "node:crypto";
import { currentUser, startSession } from "@/lib/auth";
import { isUniqueViolation, query } from "@/lib/db";
import { json, readJson, str } from "@/lib/http";
import { checkOtp } from "@/lib/otp";
import { normalizeEmail } from "@/lib/validate";

export const runtime = "nodejs";

const findByEmail = async (email: string) =>
  (await query<{ id: string }>`select id from users where email = ${email}`)[0];

// login, or register when the email is new
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);
  const email = normalizeEmail(str(body.value));
  const code = str(body.code).trim();
  if (!email || !/^\d{6}$/.test(code)) return json({ error: "enter the 6 digit code" }, 400);

  try {
    if (await currentUser()) return json({ error: "already logged in" }, 400);
    if (!(await checkOtp(email, code))) return json({ error: "wrong or expired code" }, 400);

    let userId = (await findByEmail(email))?.id;
    let isNew = false;
    for (let i = 0; !userId && i < 5; i++) {
      const handle = "user" + String(randomInt(0, 100_000_000)).padStart(8, "0");
      try {
        const rows = await query<{ id: string }>`
          insert into users (handle, email) values (${handle}, ${email}) returning id`;
        userId = rows[0].id;
        isNew = true;
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        userId = (await findByEmail(email))?.id; // raced with another register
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
