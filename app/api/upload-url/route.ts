import { db, VIDEO_BUCKET } from "@/lib/server/supabase";
import { baseType, VIDEO_TYPES } from "@/lib/server/validate";

/**
 * Step 1 of saving a video: give the phone a one-time upload link, so the
 * video goes straight to private storage (it's too big to pass through our server).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const type = baseType(String(body?.contentType ?? ""));
  const ext = VIDEO_TYPES[type];
  if (!ext) return Response.json({ error: "This video format isn't supported." }, { status: 400 });

  const path = `${crypto.randomUUID()}.${ext}`;
  try {
    const { data, error } = await db().storage.from(VIDEO_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("no upload url");
    return Response.json({ path: data.path, token: data.token, contentType: type });
  } catch (e) {
    console.error("upload-url failed", e);
    return Response.json({ error: "Couldn't prepare the upload. Try again." }, { status: 500 });
  }
}
