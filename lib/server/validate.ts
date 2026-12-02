import "server-only";

export const APP_TIME_ZONE = "Asia/Kolkata";
export const MAX_MESSAGE = 2000;
export const MAX_PER_EMAIL_PER_DAY = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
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

/** Today's date in India as YYYY-MM-DD. */
export function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(new Date());
}

function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Accepts tomorrow up to one year ahead (one day of slack each side for phone clocks / time zones). */
export function validDeliverOn(v: unknown): string | null {
  const s = String(v ?? "");
  if (!DATE_RE.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`))) return null;
  const today = todayKey();
  return s >= today && s <= addDays(today, 367) ? s : null;
}

export function formatDeliverOn(key: string): string {
  return new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
