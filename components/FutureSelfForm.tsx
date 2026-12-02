"use client";

import { Suspense, useState } from "react";
import ModeToggle, { type Mode } from "./ModeToggle";
import ChatBox from "./ChatBox";
import DatePicker, { DatePickerSkeleton } from "./DatePicker";
import VideoRecorder from "./VideoRecorder";
import TimePicker from "./TimePicker";
import { combine, formatWhen, maxDate, MIN_LEAD_MINUTES } from "@/lib/dates";
import { submitLetter } from "@/lib/submit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold">
        <span className="flex size-6 items-center justify-center rounded-full bg-ink text-xs text-paper">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function FutureSelfForm() {
  const [mode, setMode] = useState<Mode>("message");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [video, setVideo] = useState<Blob | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState("09:00");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sealed, setSealed] = useState<{ email: string; when: Date; mode: Mode } | null>(null);

  async function seal() {
    setError("");
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) return setError("Enter a valid email address in step 1.");
    if (mode === "message" && !message) return setError("Write your message and tap the arrow to add it.");
    if (mode === "video" && !video) return setError("Record your video first.");
    if (!date) return setError("Pick the day it should arrive.");
    const when = combine(date, time);
    if (when.getTime() < Date.now() + MIN_LEAD_MINUTES * 60_000) {
      return setError(`Pick a time at least ${MIN_LEAD_MINUTES} minutes from now.`);
    }
    const latest = maxDate();
    latest.setHours(23, 59, 59, 999);
    if (when > latest) return setError("Pick a day within one year from today.");

    setSending(true);
    try {
      await submitLetter({
        mode,
        email: cleanEmail,
        deliverAt: when.toISOString(),
        ...(mode === "message" ? { message } : { video: video! }),
      });
      setSealed({ email: cleanEmail, when, mode });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setSealed(null);
    setMessage("");
    setVideo(null);
    setDate(null);
    setTime("09:00");
    setEmail("");
    setMode("message");
  }

  if (sealed) {
    return (
      <div className="flex flex-col items-center pt-10 text-center animate-rise">
        <div className="relative mb-8 h-24 w-36" aria-hidden="true">
          <div className="absolute inset-0 rounded-lg border border-line bg-card shadow-[0_14px_30px_-16px_rgba(43,33,24,.45)]" />
          <div className="absolute inset-x-0 top-0 h-16 overflow-hidden">
            <div className="absolute top-[-52px] left-1/2 size-[104px] -translate-x-1/2 rotate-45 border border-line bg-[#f1e4d1]" />
          </div>
          <div className="absolute top-11 left-1/2 size-8 -translate-x-1/2 rounded-full bg-accent" />
        </div>
        <h1 className="font-serif text-3xl font-semibold">Your {sealed.mode} is sealed.</h1>
        <p className="mt-3 font-serif text-xl text-accent-dark">Arrives on {formatWhen(sealed.when)}</p>
        <p className="mt-4 max-w-[34ch] text-muted">
          We&apos;ll send it to <span className="font-medium text-ink">{sealed.email}</span>.
        </p>

        <div className="mt-6 w-full rounded-2xl border-2 border-accent bg-card p-4 text-left">
          <p className="font-semibold">Do this now so your future email isn&apos;t lost in Spam:</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-snug">
            <li>Open <b>Gmail</b>. We just sent you an email: &quot;Your {sealed.mode} to your future self is saved&quot;.</li>
            <li>Not in your Inbox? Open the <b>Spam</b> folder, open the email and tap <b>Not spam</b>.</li>
            <li><b>Reply</b> to it with &quot;got it&quot;. This tells Gmail to trust us.</li>
          </ol>
        </div>

        <button type="button" onClick={reset} className="mt-8 rounded-full border border-accent px-6 py-3 font-semibold text-accent-dark">
          Write another one
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <h1 className="font-serif text-[40px] leading-tight font-semibold">
          Dear <em className="font-normal text-accent">future</em> me
        </h1>
        <p className="mx-auto mt-2 max-w-[32ch] text-muted">
          Leave something for the person you&apos;ll be. We&apos;ll email it to you on the day you choose.
        </p>
      </header>

      <ModeToggle mode={mode} onChange={(m) => { setMode(m); setError(""); }} />

      <Step n={1} title="Your email">
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@gmail.com"
          className="w-full rounded-xl border border-line bg-card px-4 py-3 text-[16px] outline-none placeholder:text-muted/70 focus:border-accent"
        />
      </Step>

      <Step n={2} title={mode === "message" ? "Your message" : "Your video"}>
        {mode === "message" ? (
          <ChatBox message={message} onChange={setMessage} />
        ) : (
          <VideoRecorder video={video} onChange={setVideo} />
        )}
      </Step>

      <Step n={3} title="When should it arrive?">
        <Suspense fallback={<DatePickerSkeleton />}>
          <DatePicker value={date} onChange={setDate} />
        </Suspense>
        <TimePicker value={time} onChange={setTime} />
        {date && (
          <p className="text-center text-sm text-muted">
            Arrives on <span className="font-semibold text-ink">{formatWhen(combine(date, time))}</span>
          </p>
        )}
      </Step>

      {error && (
        <p role="alert" className="rounded-xl bg-[#fcebeb] px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <button
        type="button"
        onClick={seal}
        disabled={sending}
        className="rounded-full bg-accent py-4 text-[17px] font-semibold text-white transition active:scale-[.98] disabled:opacity-60"
      >
        {sending ? "Sealing…" : mode === "message" ? "Seal my message" : "Seal my video"}
      </button>

      <p className="text-center text-xs leading-relaxed text-muted">
        Only you will receive this. It&apos;s deleted from our system after it&apos;s delivered.
      </p>
    </div>
  );
}
