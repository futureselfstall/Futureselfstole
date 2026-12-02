"use client";

import { formatTime } from "@/lib/dates";

const QUICK = [
  { label: "Morning", value: "09:00" },
  { label: "Afternoon", value: "14:00" },
  { label: "Evening", value: "19:00" },
  { label: "Midnight", value: "00:00" },
];

export default function TimePicker({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-3">
      <div className="flex items-center gap-3">
        <label htmlFor="time" className="flex-none text-sm font-medium text-muted">
          Time
        </label>
        <input
          id="time"
          type="time"
          step={300}
          value={value}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-center text-[18px] font-semibold tabular-nums outline-none focus:border-accent"
        />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {QUICK.map((q) => {
          const active = q.value === value;
          return (
            <button
              key={q.value}
              type="button"
              onClick={() => onChange(q.value)}
              aria-pressed={active}
              className={`rounded-full border px-1 py-1.5 text-xs transition ${
                active ? "border-accent bg-accent-soft font-semibold text-accent-dark" : "border-line text-muted hover:border-accent"
              }`}
            >
              {q.label}
              <span className="block text-[11px] opacity-75">{formatTime(q.value)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
