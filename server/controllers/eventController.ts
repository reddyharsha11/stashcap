import type { Request, Response } from 'express'
import * as eventService from '../services/eventService.js'

export async function create(req: Request, res: Response) {
  await eventService.recordEvent(
    req.validatedBody as {
      event_type: 'view' | 'download' | 'outbound_click'
      resource_id: string | null
      featured_id: string | null
      path: string
    }
  )
  res.status(201).json({ ok: true })
}
