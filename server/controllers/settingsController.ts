import type { Request, Response } from 'express'
import * as settingsService from '../services/settingsService.js'

export async function getPublic(_req: Request, res: Response) {
  const data = await settingsService.getPublicSettings()
  res.json(data)
}

export async function updatePages(req: Request, res: Response) {
  const settings = await settingsService.updatePagesSettings(
    req.validatedBody as Record<string, unknown>
  )
  res.json({ settings })
}

export async function updateGeneral(req: Request, res: Response) {
  const settings = await settingsService.updateGeneralSettings(
    req.validatedBody as Record<string, unknown>
  )
  res.json({ settings })
}

export async function getHero(_req: Request, res: Response) {
  const hero = await settingsService.getHeroSettings()
  res.json({ hero })
}

export async function updateHero(req: Request, res: Response) {
  const hero = await settingsService.updateHeroSettings(
    req.validatedBody as Record<string, unknown>
  )
  res.json({ hero })
}
