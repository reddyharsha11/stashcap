import type { Request, Response } from 'express'
import * as analyticsService from '../services/analyticsService.js'

export async function overview(_req: Request, res: Response) {
  const data = await analyticsService.getOverviewStats()
  res.json(data)
}

export async function summary(req: Request, res: Response) {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 30))
  const data = await analyticsService.getAnalyticsSummary(days)
  res.json(data)
}
