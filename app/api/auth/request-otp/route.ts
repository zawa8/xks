import { json, readJson, str } from "@/lib/http";
import { createOtp } from "@/lib/otp";
import { sendOtp } from "@/lib/send";
import { normalizeEmail } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);
  const email = normalizeEmail(str(body.value));
  if (!email) return json({ error: "enter a valid email" }, 400);

  try {
    const otp = await createOtp(email);
    if ("error" in otp) return json({ error: otp.error }, otp.status);
    await sendOtp(email, otp.code);
    return json({ ok: true });
  } catch (e) {
    console.error("request-otp failed", e);
    return json({ error: "could not send code, try again later" }, 500);
  }
}
