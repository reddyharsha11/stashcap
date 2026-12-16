export const env = {
  get port() {
    return Number(process.env.PORT) || 3001
  },
  get supabaseUrl() {
    return process.env.SUPABASE_URL || ''
  },
  get supabaseServiceRoleKey() {
    return process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  }
}
