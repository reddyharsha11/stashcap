import type { Request, Response } from 'express'
import * as mediaService from '../services/mediaService.js'

export async function list(_req: Request, res: Response) {
  const items = await mediaService.listMedia()
  res.json({ items })
}

export async function sign(req: Request, res: Response) {
  const { filename, bucket } = req.validatedBody as {
    filename: string
    bucket: 'media' | 'downloads'
  }
  const signed = await mediaService.createSignedUpload(filename, bucket)
  res.json(signed)
}

export async function create(req: Request, res: Response) {
  const item = await mediaService.createMediaRecord(
    req.validatedBody as Record<string, unknown>,
    req.user!.id
  )
  res.status(201).json({ item })
}

export async function remove(req: Request, res: Response) {
  await mediaService.deleteMedia(String(req.params.id))
  res.status(204).end()
}
