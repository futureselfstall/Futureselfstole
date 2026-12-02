"use client";

import { useState } from "react";

export const MAX_MESSAGE = 2000;

function Bubble({ from, children }: { from: "bot" | "me"; children: React.ReactNode }) {
  if (from === "bot") {
    return (
      <div className="flex items-end gap-2 animate-rise">
        <div className="flex size-7 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-dark" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" strokeLinecap="round" />
          </svg>
        </div>
        <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-line/50 px-3.5 py-2.5 text-[15px] leading-snug">{children}</div>
      </div>
    );
  }
  return (
    <div className="ml-auto max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-accent-soft px-3.5 py-2.5 text-[15px] leading-snug text-[#712b13] animate-rise">
      {children}
    </div>
  );
}

export default function ChatBox({ message, onChange }: { message: string; onChange: (m: string) => void }) {
  const [draft, setDraft] = useState(message);
  const [editing, setEditing] = useState(message === "");
  const tooLong = draft.length > MAX_MESSAGE;

  function send() {
    const text = draft.trim();
    if (!text || tooLong) return;
    onChange(text);
    setEditing(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-3">
      <Bubble from="bot">Drop your message. I&apos;ll send it to you on the date you pick.</Bubble>

      {!editing && message && (
        <>
          <Bubble from="me">{message}</Bubble>
          <button
            type="button"
            onClick={() => { setDraft(message); setEditing(true); }}
            className="-mt-1 self-end text-xs font-medium text-accent-dark underline underline-offset-2"
          >
            Edit message
          </button>
          <Bubble from="bot">Got it. Now pick the day it should reach you.</Bubble>
        </>
      )}

      {editing && (
        <div>
          <label htmlFor="message" className="sr-only">Your message to your future self</label>
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-paper/40 py-1.5 pr-1.5 pl-3.5 focus-within:border-accent">
            <textarea
              id="message"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Dear future me…"
              className="max-h-60 min-h-[72px] flex-1 resize-none bg-transparent py-1.5 text-[16px] leading-snug outline-none placeholder:text-muted/70"
            />
            <button
              type="button"
              onClick={send}
              disabled={!draft.trim() || tooLong}
              aria-label="Send message"
              className="flex size-10 flex-none items-center justify-center rounded-full bg-accent text-white transition disabled:opacity-35"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <p className={`mt-1 text-right text-xs ${tooLong ? "font-semibold text-danger" : "text-muted"}`}>
            {draft.length} / {MAX_MESSAGE}
          </p>
        </div>
      )}
    </div>
  );
}
