"use client";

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
    </div>
  );
}
