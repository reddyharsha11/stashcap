import { ApiError } from '../utils/ApiError.js'
import { isValidHttpUrl, isValidUrlOrPath } from '../utils/sanitize.js'

export const FEATURED_TABLE = 'featured'
export const FEATURED_SELECT = '*'

export function parseFeaturedInput(body: Record<string, unknown>) {
  const title = String(body.title || '').trim()
  const post_url = String(body.post_url || '').trim()
  if (title.length < 2 || title.length > 140) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Title must be between 2 and 140 characters')
  }
  if (!isValidHttpUrl(post_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'post_url must start with http:// or https://')
  }
  const thumbnail_url = body.thumbnail_url ? String(body.thumbnail_url).trim() : null
  if (thumbnail_url && !isValidUrlOrPath(thumbnail_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'thumbnail_url must be an http(s) URL or root-relative path')
  }

  return {
    title,
    caption: String(body.caption || '').trim(),
    post_url,
    thumbnail_url,
    media_type: ['reel', 'carousel', 'post'].includes(String(body.media_type))
      ? String(body.media_type)
      : 'reel',
    sort_order: Number(body.sort_order) || 0,
    visible: body.visible !== false
  }
}
