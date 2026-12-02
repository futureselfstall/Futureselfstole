import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db, VIDEO_BUCKET } from "@/lib/server/supabase";

export const metadata: Metadata = {
  title: "Your video from the past · Dear Future Me",
  robots: { index: false, follow: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadVideo(token: string) {
  await connection(); // always look this up fresh, per visit
  if (!UUID_RE.test(token)) return null;
  const supabase = db();
  const { data } = await supabase
    .from("letters")
    .select("video_path, created_at")
    .eq("view_token", token)
    .eq("kind", "video")
    .eq("status", "sent")
    .maybeSingle();
  if (!data?.video_path) return null;
  // Short-lived link: the email link keeps working, but the raw video URL can't be shared around.
  const { data: signed } = await supabase.storage.from(VIDEO_BUCKET).createSignedUrl(data.video_path, 60 * 60);
  if (!signed?.signedUrl) return null;
  return { url: signed.signedUrl, createdAt: data.created_at as string };
}

async function VideoContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const video = await loadVideo(token);

  if (!video) {
    return (
      <div className="pt-16 text-center">
        <h1 className="font-serif text-3xl font-semibold">This video isn&apos;t available</h1>
        <p className="mx-auto mt-3 max-w-[34ch] text-muted">
          Videos are deleted 30 days after they&apos;re delivered, to keep them private. The link may also be mistyped.
        </p>
      </div>
    );
  }

  const written = new Date(video.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div className="flex flex-col gap-5 animate-rise">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[.14em] text-accent uppercase">Dear Future Me</p>
        <h1 className="mt-2 font-serif text-[32px] leading-tight font-semibold">A video from your past self</h1>
        <p className="mt-2 text-muted">Recorded on {written}</p>
      </header>
      <video src={video.url} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />
      <p className="text-center text-xs text-muted">This private video is deleted 30 days after delivery. Save it if you want to keep it.</p>
    </div>
  );
}

export default function VideoPage({ params }: PageProps<"/v/[token]">) {
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-10 pb-14">
      <Suspense fallback={<div className="mt-10 aspect-[3/4] w-full animate-pulse rounded-2xl bg-line/60" aria-hidden="true" />}>
        <VideoContent params={params} />
      </Suspense>
    </main>
  );
}
