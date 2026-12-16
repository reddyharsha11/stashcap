import type { NextFunction, Request, Response } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError, asyncHandler } from '../utils/ApiError.js'

export type StaffRole = 'admin' | 'editor'

export interface AuthenticatedUser {
  id: string
  email: string
  role: StaffRole
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
      validatedBody?: unknown
    }
  }
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header')
  }
  const token = header.slice('Bearer '.length).trim()
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing bearer token')
  }

  const db = getSupabaseAdmin()
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired session token')
  }

  const role = data.user.app_metadata?.role as StaffRole | undefined
  if (role !== 'admin' && role !== 'editor') {
    throw new ApiError(403, 'FORBIDDEN', 'Staff role required')
  }

  const { data: profile } = await db
    .from('profiles')
    .select('is_active')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profile && profile.is_active === false) {
    throw new ApiError(403, 'ACCOUNT_DEACTIVATED', 'Your account has been deactivated')
  }

  req.user = {
    id: data.user.id,
    email: data.user.email || '',
    role
  }
  next()
})

export function requireRole(...allowed: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'))
    }
    if (!allowed.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'Insufficient permissions for this action'))
    }
    next()
  }
}
