const dev = process.env.NODE_ENV !== "production";

// email otp via resend. in development without keys the code is printed in the server log.
export async function sendOtp(to: string, code: string) {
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
