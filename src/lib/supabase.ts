import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Accepts the publishable key (sb_publishable_…) or the legacy anon key.
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);
export const PHOTO_BUCKET = "listing-photos";
export const publicPhotoUrl = (path: string) => `${url}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;

let client: SupabaseClient | null = null;

/** Browser client. Every read and write is limited by the security rules in supabase/schema.sql. */
export function getSupabase(): SupabaseClient {
  client ??= createClient(url!, key!, { auth: { storageKey: "campus-market-auth" } });
  return client;
}

/** Signed-out client for server-rendered link previews. */
export const createAnonClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
