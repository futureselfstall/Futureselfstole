import "server-only";
import { createClient } from "@supabase/supabase-js";

export const VIDEO_BUCKET = "videos";

/** Server-only Supabase client. Uses the secret key, so it must never reach the browser. */
export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Server is missing SUPABASE_SECRET_KEY. Add it to .env.local.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
