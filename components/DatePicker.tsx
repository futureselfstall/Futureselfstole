"use client";

import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { formatLong, maxDate, minDate, toKey } from "@/lib/dates";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Shown while the calendar loads in the browser. */
export function DatePickerSkeleton() {
  return <div className="h-[372px] animate-pulse rounded-2xl border border-line bg-card" aria-hidden="true" />;
}

// Must be wrapped in <Suspense fallback={<DatePickerSkeleton />}>.
export default function DatePicker({ value, onChange }: { value: string | null; onChange: (key: string) => void }) {
  // "Today" must come from the visitor's phone, not from build time on the server.
  use(browser("The calendar depends on the visitor's current date and time zone."));
  const min = useMemo(() => minDate(), []);
  const max = useMemo(() => maxDate(), []);
  const [view, setView] = useState(() => new Date(min.getFullYear(), min.getMonth(), 1));

  const canPrev = view > new Date(min.getFullYear(), min.getMonth(), 1);
  const canNext = view < new Date(max.getFullYear(), max.getMonth(), 1);

  const days = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= count; d++) cells.push(new Date(view.getFullYear(), view.getMonth(), d));
    return cells;
  }, [view]);

  const move = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const monthLabel = view.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="rounded-2xl border border-line bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => move(-1)} disabled={!canPrev} aria-label="Previous month"
          className="flex size-9 items-center justify-center rounded-full hover:bg-line/50 disabled:opacity-25">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <span className="font-semibold" aria-live="polite">{monthLabel}</span>
        <button type="button" onClick={() => move(1)} disabled={!canNext} aria-label="Next month"
          className="flex size-9 items-center justify-center rounded-full hover:bg-line/50 disabled:opacity-25">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="py-1 text-xs font-medium text-muted" aria-hidden="true">{w}</span>
        ))}
        {days.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = toKey(d);
          const disabled = d < min || d > max;
          const selected = key === value;
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(key)}
              aria-pressed={selected}
              aria-label={formatLong(key)}
              className={`mx-auto flex size-10 items-center justify-center rounded-full text-[15px] transition ${
                selected
                  ? "bg-accent font-semibold text-white"
                  : disabled
                    ? "text-muted/35"
                    : "hover:bg-accent-soft"
              }`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>

      <p className="mt-2 border-t border-line pt-2.5 text-center text-sm text-muted">
        {value ? <>Arrives on <span className="font-semibold text-ink">{formatLong(value)}</span></> : "Pick any day up to one year from now"}
      </p>
    </div>
  );
}
