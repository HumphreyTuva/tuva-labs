import { createClient } from '@supabase/supabase-js';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const opt = { auth: { persistSession: false } };
export const hasDb = !!url && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const anon = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opt);
export const admin = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, opt);
