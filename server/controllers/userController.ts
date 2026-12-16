import type { Request, Response } from 'express'
import * as userService from '../services/userService.js'
import type { StaffRole } from '../middleware/auth.js'

export async function getMe(req: Request, res: Response) {
  const profile = await userService.getOwnProfile(req.user!.id)
  res.json({ user: req.user, profile })
}

export async function updateProfile(req: Request, res: Response) {
  const { full_name } = req.validatedBody as { full_name: string }
  const profile = await userService.updateOwnProfile(req.user!, full_name)
  res.json({ profile })
}

export async function list(_req: Request, res: Response) {
  const items = await userService.listUsers()
  res.json({ items })
}

export async function invite(req: Request, res: Response) {
  const { email, role, full_name } = req.validatedBody as {
    email: string
    role: StaffRole
    full_name: string
  }
  const user = await userService.inviteUser(email, role, full_name)
  res.status(201).json({ user })
}

export async function update(req: Request, res: Response) {
  const { role, is_active } = req.validatedBody as { role: StaffRole; is_active: boolean }
  const user = await userService.updateUserRoleAndStatus(String(req.params.id), role, is_active)
  res.json({ user })
}
