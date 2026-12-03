import type { Kind } from "./validate";

const dev = process.env.NODE_ENV !== "production";

async function sendEmail(to: string, code: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) {
    if (dev) return void console.log(`[dev otp] ${to}: ${code}`);
    throw new Error("email provider not configured");
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `your xks code: ${code}`,
      text: `your xks code is ${code}. it expires in 10 minutes. if you did not ask for it, ignore this email.`,
    }),
  });
  if (!r.ok) throw new Error(`email send failed (${r.status})`);
}

async function sendSms(to: string, code: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  const svc = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!sid || !token || (!from && !svc)) {
    if (dev) return void console.log(`[dev otp] ${to}: ${code}`);
    throw new Error("sms provider not configured");
  }
  const body = new URLSearchParams({ To: to, Body: `your xks code is ${code}. it expires in 10 minutes.` });
  if (svc) body.set("MessagingServiceSid", svc);
  else body.set("From", from as string);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64") },
    body,
  });
  if (!r.ok) throw new Error(`sms send failed (${r.status})`);
}

export const sendOtp = (kind: Kind, to: string, code: string) =>
  kind === "email" ? sendEmail(to, code) : sendSms(to, code);
