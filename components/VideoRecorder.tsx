"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export const MAX_SECONDS = 60;

type Phase = "off" | "starting" | "ready" | "recording" | "done" | "error";

// Safari records MP4, Chrome/Android records WebM. Pick the first one this phone supports.
function pickMimeType(): string {
  const types = ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  if (typeof MediaRecorder === "undefined") return "";
  return types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

function fmt(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function VideoRecorder({ video, onChange }: { video: Blob | null; onChange: (b: Blob | null) => void }) {
  const liveRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [phase, setPhase] = useState<Phase>(video ? "done" : "off");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  // Make a playable URL for the recorded clip, and free it when the clip changes.
  const playbackUrl = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
  useEffect(() => () => { if (playbackUrl) URL.revokeObjectURL(playbackUrl); }, [playbackUrl]);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  // Turn the camera off when leaving the page or switching to Message mode.
  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    stopCamera();
  }, []);

  async function startCamera(mode = facing) {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser can't record video. Try Chrome on Android or Safari on iPhone.");
      setPhase("error");
      return;
    }
    setPhase("starting");
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      });
      streamRef.current = stream;
      if (liveRef.current) {
        liveRef.current.srcObject = stream;
        await liveRef.current.play().catch(() => {});
      }
      setPhase("ready");
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(
        name === "NotAllowedError"
          ? "Camera access was blocked. Allow camera and microphone in your browser settings, then try again."
          : "Couldn't start the camera. Close other apps using it and try again.",
      );
      setPhase("error");
    }
  }

  function flipCamera() {
    const next = facing === "user" ? "environment" : "user";
    setFacing(next);
    startCamera(next);
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    const mimeType = pickMimeType();
    const chunks: Blob[] = [];
    // Low bitrate keeps a 60-second clip around 4 MB, so ~180 videos fit in free storage.
    const rec = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 450_000,
      audioBitsPerSecond: 64_000,
    });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopCamera();
      onChange(new Blob(chunks, { type: rec.mimeType || mimeType || "video/webm" }));
      setPhase("done");
    };
    recorderRef.current = rec;
    rec.start(1000);
    setSeconds(0);
    setPhase("recording");
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS && rec.state === "recording") rec.stop();
        return Math.min(s + 1, MAX_SECONDS);
      });
    }, 1000);
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  function retake() {
    onChange(null);
    startCamera();
  }

  const live = phase === "starting" || phase === "ready" || phase === "recording";

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="relative aspect-[3/4] w-full bg-[#2c2c2a]">
        {/* Live camera */}
        <video
          ref={liveRef}
          muted
          playsInline
          className={`absolute inset-0 size-full object-cover ${facing === "user" ? "-scale-x-100" : ""} ${live ? "" : "hidden"}`}
        />

        {/* Recorded clip */}
        {phase === "done" && playbackUrl && (
          <video src={playbackUrl} controls playsInline className="absolute inset-0 size-full bg-black object-contain" />
        )}

        {/* Camera off */}
        {(phase === "off" || phase === "error") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
            <p className="text-[15px] leading-snug text-white/80">
              {phase === "error" ? error : `Look into the camera and talk to future you. Up to ${MAX_SECONDS} seconds.`}
            </p>
            <button type="button" onClick={() => startCamera()} className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-ink">
              {phase === "error" ? "Try again" : "Turn on camera"}
            </button>
          </div>
        )}

        {phase === "starting" && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white/80">Starting camera…</p>
        )}

        {/* Timer */}
        {(phase === "ready" || phase === "recording") && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
            {phase === "recording" && <span className="size-2 animate-pulse rounded-full bg-[#e24b4a]" />}
            {fmt(seconds)} / {fmt(MAX_SECONDS)}
          </div>
        )}

        {/* Controls */}
        {(phase === "ready" || phase === "recording") && (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-8">
            <span className="size-11" />
            <button
              type="button"
              onClick={phase === "recording" ? stopRecording : startRecording}
              aria-label={phase === "recording" ? "Stop recording" : "Start recording"}
              className="flex size-16 items-center justify-center rounded-full border-4 border-white"
            >
              <span className={`bg-[#e24b4a] transition-all ${phase === "recording" ? "size-6 rounded-md" : "size-12 rounded-full"}`} />
            </button>
            <button
              type="button"
              onClick={flipCamera}
              disabled={phase === "recording"}
              aria-label="Switch camera"
              className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" />
                <path d="M9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {phase === "done" && (
        <div className="flex items-center justify-between px-3.5 py-2.5 text-sm">
          <span className="text-muted">Watch it back. Happy with it?</span>
          <button type="button" onClick={retake} className="font-semibold text-accent-dark underline underline-offset-2">
            Record again
          </button>
        </div>
      )}
    </div>
  );
}
