import { json, readJson, str } from "@/lib/http";
import { createOtp } from "@/lib/otp";
import { sendOtp } from "@/lib/send";
import { normalize } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return json({ error: "bad request" }, 400);
  const kind = body.kind;
  if (kind !== "email" && kind !== "phone") return json({ error: "bad request" }, 400);
  const id = normalize(kind, str(body.value));
  if (!id) return json({ error: kind === "email" ? "enter a valid email" : "enter a valid mobile number" }, 400);

  try {
    const otp = await createOtp(id);
    if ("error" in otp) return json({ error: otp.error }, otp.status);
    await sendOtp(kind, id, otp.code);
    return json({ ok: true });
  } catch (e) {
    console.error("request-otp failed", e);
    return json({ error: "could not send code, try again later" }, 500);
  }
}
