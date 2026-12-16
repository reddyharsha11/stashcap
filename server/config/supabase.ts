import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env.js'

let cachedClient: SupabaseClient | null = null

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient
  const url = env.supabaseUrl
  const key = env.supabaseServiceRoleKey
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables')
  }
  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  return cachedClient
}
