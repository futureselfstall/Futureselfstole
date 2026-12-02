import { createClient } from "@supabase/supabase-js";

export type Submission = {
  mode: "message" | "video";
  email: string;
  deliverAt: string; // exact moment, ISO format
  message?: string;
  video?: Blob;
};

async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("No internet connection. Check your network and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data as T;
}

/** Uploads the video (if any) straight to private storage, then saves the letter. */
export async function submitLetter(s: Submission): Promise<void> {
  let videoPath: string | undefined;

  if (s.mode === "video" && s.video) {
    const { path, token, contentType } = await post<{ path: string; token: string; contentType: string }>("/api/upload-url", {
      contentType: s.video.type || "video/webm",
    });
    const storage = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    ).storage;
    const { error } = await storage.from("videos").uploadToSignedUrl(path, token, s.video, { contentType });
    if (error) throw new Error("Your video didn't upload. Check your connection and try again.");
    videoPath = path;
  }

  await post("/api/letters", {
    kind: s.mode,
    email: s.email,
    deliverAt: s.deliverAt,
    message: s.mode === "message" ? s.message : undefined,
    videoPath,
  });
}
