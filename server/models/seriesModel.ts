import { ApiError } from '../utils/ApiError.js'
import { isValidUrlOrPath, slugify } from '../utils/sanitize.js'

export const SERIES_TABLE = 'series'
export const SERIES_SELECT = '*'

export function parseSeriesInput(body: Record<string, unknown>) {
  const title = String(body.title || '').trim()
  if (title.length < 2 || title.length > 120) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Series title must be between 2 and 120 characters')
  }
  const slug = slugify(String(body.slug || title))
  if (!slug) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Valid slug is required')
  }
  const cover_url = body.cover_url ? String(body.cover_url).trim() : null
  if (cover_url && !isValidUrlOrPath(cover_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'cover_url must be an http(s) URL or root-relative path')
  }

  return {
    title,
    slug,
    description: String(body.description || '').trim(),
    cover_url,
    sort_order: Number(body.sort_order) || 0,
    published: body.published !== false
  }
}
