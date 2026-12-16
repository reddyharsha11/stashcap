import type { Request, Response } from 'express'
import * as categoryService from '../services/categoryService.js'

export async function list(_req: Request, res: Response) {
  const items = await categoryService.listCategories()
  res.json({ items })
}

export async function create(req: Request, res: Response) {
  const item = await categoryService.createCategory(req.validatedBody as Record<string, unknown>)
  res.status(201).json({ item })
}

export async function update(req: Request, res: Response) {
  const item = await categoryService.updateCategory(
    String(req.params.id),
    req.validatedBody as Record<string, unknown>
  )
  res.json({ item })
}

export async function remove(req: Request, res: Response) {
  await categoryService.deleteCategory(String(req.params.id))
  res.status(204).end()
}
