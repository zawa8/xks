import { endSession } from "@/lib/auth";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST() {
  await endSession();
  return json({ ok: true });
}
