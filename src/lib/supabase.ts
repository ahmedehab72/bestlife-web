import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY;

if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_KEY (see .env.example).");

/** Publishable key only. Every admin read/write goes through RLS and `admin_*` functions that check the admins table. */
export const supabase = createClient(url, key);
