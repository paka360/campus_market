import { isSupabaseConfigured } from "@/lib/supabase";
import { demoBackend } from "./demo";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

export const backend: Backend = isSupabaseConfigured ? supabaseBackend : demoBackend;
export { PAGE_SIZE } from "./types";
