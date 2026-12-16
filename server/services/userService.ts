import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { PROFILE_TABLE } from '../models/userModel.js'
import type { StaffRole } from '../middleware/auth.js'

export async function getOwnProfile(userId: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db.from(PROFILE_TABLE).select('*').eq('id', userId).maybeSingle()
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data
}

export async function updateOwnProfile(user: { id: string; email: string; role: StaffRole }, fullName: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(PROFILE_TABLE)
    .upsert({ id: user.id, email: user.email, full_name: fullName, role: user.role })
    .select('*')
    .single()
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data
}

export async function listUsers() {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(PROFILE_TABLE)
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function inviteUser(email: string, role: StaffRole, fullName: string) {
  const db = getSupabaseAdmin()
  const { data: invited, error } = await db.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName }
  })
  if (error || !invited.user) {
    throw new ApiError(400, 'INVITE_ERROR', error?.message || 'Could not invite user')
  }

  await db.auth.admin.updateUserById(invited.user.id, {
    app_metadata: { role }
  })

  const { data: profile, error: profErr } = await db
    .from(PROFILE_TABLE)
    .upsert({ id: invited.user.id, email, full_name: fullName, role, is_active: true })
    .select('*')
    .single()
  if (profErr) throw new ApiError(500, 'DB_ERROR', profErr.message)
  return profile
}

export async function updateUserRoleAndStatus(id: string, role: StaffRole, isActive: boolean) {
  const db = getSupabaseAdmin()
  await db.auth.admin.updateUserById(id, { app_metadata: { role } })
  const { data, error } = await db
    .from(PROFILE_TABLE)
    .update({ role, is_active: isActive })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}
