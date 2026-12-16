import { ApiError } from '../utils/ApiError.js'
import { slugify } from '../utils/sanitize.js'

export const CATEGORY_TABLE = 'categories'
export const CATEGORY_SELECT = '*'

export function parseCategoryInput(body: Record<string, unknown>) {
  const name = String(body.name || '').trim()
  if (name.length < 2 || name.length > 60) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Category name must be between 2 and 60 characters')
  }
  const slug = slugify(String(body.slug || name))
  if (!slug) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Valid slug is required')
  }
  return {
    name,
    slug,
    description: String(body.description || '').trim(),
    sort_order: Number(body.sort_order) || 0
  }
}
