"use client";

export type Mode = "message" | "video";

const OPTIONS: { value: Mode; label: string; icon: React.ReactNode }[] = [
  {
    value: "message",
    label: "Message",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M4 5h16v11H8l-4 4V5z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    value: "video",
    label: "Video",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="6" width="13" height="12" rx="2" />
        <path d="M16 10l5-3v10l-5-3" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="tablist" aria-label="Choose message or video" className="grid grid-cols-2 rounded-full bg-line/60 p-1">
      {OPTIONS.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-[15px] transition ${
              active ? "bg-card font-semibold text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
