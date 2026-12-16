import type { Request, Response } from 'express'
import * as featuredService from '../services/featuredService.js'

export async function listPublic(_req: Request, res: Response) {
  const items = await featuredService.listPublicFeatured()
  res.json({ items })
}

export async function listAdmin(_req: Request, res: Response) {
  const items = await featuredService.listAdminFeatured()
  res.json({ items })
}

export async function create(req: Request, res: Response) {
  const item = await featuredService.createFeatured(req.validatedBody as Record<string, unknown>)
  res.status(201).json({ item })
}

export async function update(req: Request, res: Response) {
  const item = await featuredService.updateFeatured(
    String(req.params.id),
    req.validatedBody as Record<string, unknown>
  )
  res.json({ item })
}

export async function remove(req: Request, res: Response) {
  await featuredService.deleteFeatured(String(req.params.id))
  res.status(204).end()
}
