import { createClient } from '@supabase/supabase-js'

// `||` (not `??`): CI injects empty strings when the variables are not set yet
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || undefined
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || undefined

export const isConfigured = Boolean(url && anonKey)

// The anon key is public by design: every permission is enforced by RLS in Postgres.
export const supabase = createClient(url ?? 'http://localhost:54321', anonKey ?? 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
