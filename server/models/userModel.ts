import { ApiError } from '../utils/ApiError.js'

export const PROFILE_TABLE = 'profiles'

export function parseProfileUpdateInput(body: Record<string, unknown>) {
  const full_name = String(body.full_name || '').trim()
  if (full_name.length < 1 || full_name.length > 100) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Name must be between 1 and 100 characters')
  }
  return { full_name }
}

export function parseInviteUserInput(body: Record<string, unknown>) {
  const email = String(body.email || '').trim().toLowerCase()
  if (!email.includes('@')) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Valid email is required')
  }
  const role = body.role === 'admin' ? 'admin' : 'editor'
  const full_name = String(body.full_name || '').trim()
  return { email, role: role as 'admin' | 'editor', full_name }
}

export function parseUpdateUserInput(body: Record<string, unknown>) {
  const role = body.role === 'admin' ? 'admin' : 'editor'
  const is_active = body.is_active !== false
  return { role: role as 'admin' | 'editor', is_active }
}
