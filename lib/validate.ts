export type Kind = "email" | "phone";

export function normalizeEmail(v: string): string | null {
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}

// returns e.164. 10 digit indian numbers (6-9 start) get +91
export function normalizePhone(v: string): string | null {
  const raw = v.trim().replace(/[\s\-().]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(raw)) return raw;
  if (/^0?[6-9]\d{9}$/.test(raw)) return "+91" + raw.slice(-10);
  if (/^91[6-9]\d{9}$/.test(raw)) return "+" + raw;
  return null;
}

export const normalize = (kind: Kind, v: string) =>
  kind === "email" ? normalizeEmail(v) : normalizePhone(v);

export const HANDLE_RE = /^[a-z0-9_]{3,15}$/;
