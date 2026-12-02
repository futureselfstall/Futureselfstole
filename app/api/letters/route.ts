import { db, VIDEO_BUCKET } from "@/lib/server/supabase";
import { sendConfirmation } from "@/lib/server/mailer";
import { cleanEmail, MAX_MESSAGE, MAX_PER_EMAIL_PER_DAY, validDeliverAt, VIDEO_PATH_RE } from "@/lib/server/validate";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

/** Saves a sealed message or video, then sends the confirmation email. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Something went wrong. Try again.");

  const kind = body.kind === "video" ? "video" : body.kind === "message" ? "message" : null;
  const email = cleanEmail(body.email);
  const deliverAt = validDeliverAt(body.deliverAt);
  if (!kind) return bad("Choose message or video.");
  if (!email) return bad("Enter a valid email address.");
  if (!deliverAt) return bad("Pick a time at least 10 minutes from now, and within one year.");

  let message: string | null = null;
  let videoPath: string | null = null;
  if (kind === "message") {
    message = String(body.message ?? "").replace(/\r\n/g, "\n").trim();
    if (!message) return bad("Write your message first.");
    if (message.length > MAX_MESSAGE) return bad(`Keep your message under ${MAX_MESSAGE} characters.`);
  } else {
    videoPath = String(body.videoPath ?? "");
    if (!VIDEO_PATH_RE.test(videoPath)) return bad("Your video didn't upload. Try again.");
  }

  try {
    const supabase = db();

    // Stop one email address from being flooded.
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await supabase
      .from("letters")
      .select("id", { count: "exact", head: true })
      .eq("email", email)
      .gte("created_at", since);
    if ((count ?? 0) >= MAX_PER_EMAIL_PER_DAY) return bad("This email has sent enough letters for today. Try again tomorrow.", 429);

    if (videoPath) {
      const { data: exists } = await supabase.storage.from(VIDEO_BUCKET).exists(videoPath);
      if (!exists) return bad("Your video didn't upload. Try again.");
    }

    const { error } = await supabase.from("letters").insert({
      kind,
      email,
      message,
      video_path: videoPath,
      deliver_at: deliverAt,
    });
    if (error) {
      if (error.code === "23505") return bad("This video was already sealed.", 409);
      throw error;
    }
  } catch (e) {
    console.error("save letter failed", e);
    return bad("Couldn't save right now. Try again in a moment.", 500);
  }

  // The letter is saved either way; a failed confirmation shouldn't fail the request.
  try {
    await sendConfirmation(email, kind, deliverAt);
  } catch (e) {
    console.error("confirmation email failed", e);
  }

  return Response.json({ ok: true, deliverAt });
}
