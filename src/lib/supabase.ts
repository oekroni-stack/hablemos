import { createClient } from '@supabase/supabase-js'

// Only the public URL and the publishable (anon) key belong in the browser.
// Paid-service keys (Claude, Azure) live in Supabase Edge Function secrets.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(url && key)

export const supabase = isSupabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null
