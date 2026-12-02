// The user picks a day ("YYYY-MM-DD") and a time ("HH:MM") in their phone's time zone.
// They are combined into one exact moment before being sent to the server.

/** Deliveries must be at least this far in the future. */
export const MIN_LEAD_MINUTES = 10;

export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Earliest day a user can pick: today (the time must still be in the future). */
export function minDate(): Date {
  return startOfToday();
}

/** Latest day a user can pick: one year from today. */
export function maxDate(): Date {
  const d = startOfToday();
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

/** Day + time on the user's phone -> exact moment. */
export function combine(dateKey: string, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = fromKey(dateKey);
  d.setHours(h, m, 0, 0);
  return d;
}

export function formatLong(key: string): string {
  return fromKey(key).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** "3:00 am" */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
}

/** "Fri, 4 December 2026 at 3:00 am" */
export function formatWhen(d: Date): string {
  return `${formatLong(toKey(d))} at ${formatTime(`${d.getHours()}:${d.getMinutes()}`)}`;
}
