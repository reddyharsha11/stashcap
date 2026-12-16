import type { Request, Response } from 'express'
import * as seriesService from '../services/seriesService.js'

export async function listPublic(req: Request, res: Response) {
  const includeResources = req.query.include === 'resources'
  const items = await seriesService.listPublicSeries(includeResources)
  res.json({ items })
}

export async function getPublicBySlug(req: Request, res: Response) {
  const data = await seriesService.getPublicSeriesBySlug(String(req.params.slug))
  res.json(data)
}

export async function listAdmin(req: Request, res: Response) {
  const items = await seriesService.listAdminSeries((req.query.q as string | undefined)?.trim())
  res.json({ items })
}

export async function getAdminById(req: Request, res: Response) {
  const item = await seriesService.getAdminSeriesById(String(req.params.id))
  res.json({ item })
}

export async function create(req: Request, res: Response) {
  const item = await seriesService.createSeries(req.validatedBody as Record<string, unknown>)
  res.status(201).json({ item })
}

export async function update(req: Request, res: Response) {
  const item = await seriesService.updateSeries(
    String(req.params.id),
    req.validatedBody as Record<string, unknown>
  )
  res.json({ item })
}

export async function remove(req: Request, res: Response) {
  await seriesService.deleteSeries(String(req.params.id))
  res.status(204).end()
}
