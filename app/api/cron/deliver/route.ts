import { timingSafeEqual } from "node:crypto";
import { db, VIDEO_BUCKET } from "@/lib/server/supabase";
import { sendMessageLetter, sendVideoLetter } from "@/lib/server/mailer";

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Two callers are allowed:
 *  - Vercel's daily backup cron, which sends CRON_SECRET (set in Vercel settings).
 *  - Supabase's 5-minute timer, which sends a token the database generated itself
 *    (table scheduler_config, see supabase/003_scheduler.sql), so nobody has to copy it by hand.
 */
async function isAuthorized(header: string, supabase: ReturnType<typeof db>) {
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (token.length < 32) return false;
  const secret = process.env.CRON_SECRET;
  if (secret && same(token, secret)) return true;
  const { data } = await supabase.from("scheduler_config").select("token").eq("id", 1).maybeSingle();
  return !!data?.token && same(token, data.token);
}

// Vercel's free plan allows up to 60 seconds per run.
export const maxDuration = 60;

const RETRY_AFTER_MINUTES = 60; // a failed letter is tried again an hour later
const STUCK_MINUTES = 15; // a "sending" letter older than this was interrupted; put it back in the queue

const TIME_BUDGET_MS = 45_000; // stop sending with time to spare; leftovers go out on the next run
const MAX_ATTEMPTS = 3;
const VIDEO_KEEP_DAYS = 30;
const ORPHAN_HOURS = 48; // uploaded but never sealed

type Letter = {
  id: string;
  kind: "message" | "video";
  email: string;
  message: string | null;
  video_path: string | null;
  view_token: string;
  attempts: number;
  created_at: string;
};

/**
 * Called every 5 minutes by Supabase's scheduler (pg_cron, see supabase/003_scheduler.sql),
 * plus once a day by Vercel as a backup (vercel.json).
 *  1. Sends every letter whose delivery time has arrived.
 *  2. Deletes delivered messages right away, and delivered videos after 30 days.
 *  3. Removes uploaded videos that were never sealed.
 */
export async function GET(req: Request) {
  const supabase = db();
  if (!(await isAuthorized(req.headers.get("authorization") ?? "", supabase))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  const report = { sent: 0, failed: 0, retryLater: 0, left: 0, videosExpired: 0, orphansRemoved: 0, errors: [] as string[] };

  // ---- 1. Deliver ----
  const now = new Date();
  // Put back letters whose earlier run was interrupted mid-send.
  await supabase
    .from("letters")
    .update({ status: "pending" })
    .eq("status", "sending")
    .lt("claimed_at", new Date(now.getTime() - STUCK_MINUTES * 60_000).toISOString());

  const { data: due, error } = await supabase
    .from("letters")
    .select("id, kind, email, message, video_path, view_token, attempts, created_at")
    .eq("status", "pending")
    .lte("deliver_at", now.toISOString())
    .order("deliver_at", { ascending: true })
    .limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  for (const l of (due ?? []) as Letter[]) {
    if (Date.now() - started > TIME_BUDGET_MS) {
      report.left++;
      continue;
    }
    // Claim it first, so two overlapping runs can never send the same letter twice.
    const { data: claimed } = await supabase
      .from("letters")
      .update({ status: "sending", claimed_at: new Date().toISOString() })
      .eq("id", l.id)
      .eq("status", "pending")
      .select("id");
    if (!claimed?.length) continue;

    try {
      if (l.kind === "message") {
        await sendMessageLetter(l.email, l.message ?? "", new Date(l.created_at));
        // Delivered: remove the message from the database completely.
        await supabase.from("letters").delete().eq("id", l.id);
      } else {
        await sendVideoLetter(l.email, l.view_token, new Date(l.created_at));
        await supabase.from("letters").update({ status: "sent", sent_at: new Date().toISOString(), last_error: null }).eq("id", l.id);
      }
      report.sent++;
    } catch (e) {
      const attempts = l.attempts + 1;
      const giveUp = attempts >= MAX_ATTEMPTS;
      await supabase
        .from("letters")
        .update({
          attempts,
          last_error: String(e).slice(0, 300),
          status: giveUp ? "failed" : "pending",
          deliver_at: new Date(Date.now() + RETRY_AFTER_MINUTES * 60_000).toISOString(),
        })
        .eq("id", l.id);
      if (giveUp) report.failed++;
      else report.retryLater++;
      report.errors.push(`${l.id}: ${String(e).slice(0, 120)}`);
    }
  }

  // ---- 2. Delete videos 30 days after delivery ----
  const cutoff = new Date(Date.now() - VIDEO_KEEP_DAYS * 86400_000).toISOString();
  const { data: old } = await supabase
    .from("letters")
    .select("id, video_path")
    .eq("status", "sent")
    .lt("sent_at", cutoff)
    .limit(500);
  if (old?.length) {
    const paths = old.map((r) => r.video_path).filter((p): p is string => !!p);
    if (paths.length) await supabase.storage.from(VIDEO_BUCKET).remove(paths);
    await supabase.from("letters").delete().in("id", old.map((r) => r.id));
    report.videosExpired = old.length;
  }

  // ---- 3. Remove uploads that were never sealed ----
  const { data: files } = await supabase.storage.from(VIDEO_BUCKET).list("", { limit: 1000 });
  const orphanCutoff = Date.now() - ORPHAN_HOURS * 3600_000;
  const oldFiles = (files ?? []).filter((f) => f.id && f.created_at && Date.parse(f.created_at) < orphanCutoff).map((f) => f.name);
  if (oldFiles.length) {
    const { data: used } = await supabase.from("letters").select("video_path").in("video_path", oldFiles);
    const keep = new Set((used ?? []).map((r) => r.video_path));
    const orphans = oldFiles.filter((n) => !keep.has(n));
    if (orphans.length) {
      await supabase.storage.from(VIDEO_BUCKET).remove(orphans);
      report.orphansRemoved = orphans.length;
    }
  }

  console.info("delivery run", report);
  return Response.json(report);
}
