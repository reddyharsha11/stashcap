import type { Request, Response } from 'express'
import * as resourceService from '../services/resourceService.js'

export async function listPublic(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12))
  const day = req.query.day ? Number(req.query.day) : undefined
  const data = await resourceService.listPublicResources({
    type: req.query.type as string | undefined,
    category: req.query.category as string | undefined,
    series: req.query.series as string | undefined,
    day: day && !Number.isNaN(day) ? day : undefined,
    q: (req.query.q as string | undefined)?.trim(),
    sort: (req.query.sort as string | undefined) || 'newest',
    page,
    limit
  })
  res.json(data)
}

export async function getPublicBySlug(req: Request, res: Response) {
  const data = await resourceService.getPublicResourceBySlug(String(req.params.slug))
  res.json(data)
}

export async function listAdmin(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20))
  const data = await resourceService.listAdminResources({
    type: req.query.type as string | undefined,
    published: req.query.published as string | undefined,
    series_id: req.query.series_id as string | undefined,
    q: (req.query.q as string | undefined)?.trim(),
    sort: (req.query.sort as string | undefined) || 'updated_at',
    dir: req.query.dir === 'asc',
    page,
    limit
  })
  res.json(data)
}

export async function getAdminById(req: Request, res: Response) {
  const item = await resourceService.getAdminResourceById(String(req.params.id))
  res.json({ item })
}

export async function create(req: Request, res: Response) {
  const item = await resourceService.createResource(
    req.validatedBody as Record<string, unknown>,
    req.user!.id
  )
  res.status(201).json({ item })
}

export async function update(req: Request, res: Response) {
  const item = await resourceService.updateResource(
    String(req.params.id),
    req.validatedBody as Record<string, unknown>
  )
  res.json({ item })
}

export async function remove(req: Request, res: Response) {
  await resourceService.deleteResource(String(req.params.id))
  res.status(204).end()
}

export async function bulk(req: Request, res: Response) {
  const { ids, action } = req.validatedBody as {
    ids: string[]
    action: 'publish' | 'unpublish' | 'delete'
  }
  await resourceService.bulkUpdateResources(ids, action)
  res.json({ ok: true })
}
