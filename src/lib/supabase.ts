import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY;

/** False when the env vars are missing (e.g. not set on the hosting platform yet). */
export const supabaseConfigured = Boolean(url && key);

// Don't throw at import time: the build prerenders pages without env vars. The UI shows a clear message instead.
/** Publishable key only. Every admin read/write goes through RLS and `admin_*` functions that check the admins table. */
export const supabase = createClient(url ?? "https://missing-env.invalid", key ?? "missing-env");
