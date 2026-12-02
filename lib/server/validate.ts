import "server-only";

export const APP_TIME_ZONE = "Asia/Kolkata";
export const MAX_MESSAGE = 2000;
export const MAX_PER_EMAIL_PER_DAY = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const VIDEO_PATH_RE = /^[0-9a-f-]{36}\.(mp4|webm|mov)$/;

export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

/** "video/webm;codecs=vp8,opus" -> "video/webm" */
export function baseType(contentType: string): string {
  return contentType.split(";")[0].trim().toLowerCase();
}

export function cleanEmail(v: unknown): string | null {
  const s = String(v ?? "").trim().toLowerCase();
  return s.length <= 254 && EMAIL_RE.test(s) ? s : null;
}

/** Accepts a moment from ~5 minutes from now up to one year (+ a day of slack) ahead. Returns ISO string. */
export function validDeliverAt(v: unknown): string | null {
  const t = Date.parse(String(v ?? ""));
  if (Number.isNaN(t)) return null;
  const now = Date.now();
  if (t < now + 5 * 60_000 || t > now + 367 * 86400_000) return null;
  return new Date(t).toISOString();
}

/** "Friday, 4 December 2026 at 3:00 am" in India time. */
export function formatDeliverAt(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: APP_TIME_ZONE });
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: APP_TIME_ZONE });
  return `${date} at ${time}`;
}
