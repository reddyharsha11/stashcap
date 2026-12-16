import type { NextFunction, Request, Response } from 'express'

export function validateBody<T>(parser: (body: Record<string, unknown>) => T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.validatedBody = parser((req.body || {}) as Record<string, unknown>)
      next()
    } catch (err) {
      next(err)
    }
  }
}
