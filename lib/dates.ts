// Dates are handled as "YYYY-MM-DD" strings (no time), because users pick a day, not a time.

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

/** Earliest date a user can pick: tomorrow. */
export function minDate(): Date {
  const d = startOfToday();
  d.setDate(d.getDate() + 1);
  return d;
}

/** Latest date a user can pick: one year from today. */
export function maxDate(): Date {
  const d = startOfToday();
  d.setFullYear(d.getFullYear() + 1);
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
