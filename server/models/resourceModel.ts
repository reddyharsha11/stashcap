import { ApiError } from '../utils/ApiError.js'
import { isValidHttpUrl, isValidUrlOrPath, sanitizeHtml, slugify } from '../utils/sanitize.js'

export const RESOURCE_TABLE = 'resources'
export const RESOURCE_SELECT =
  '*, category:categories(id,name,slug), series:series(id,title,slug)'
export const RESOURCE_RELATED_SELECT =
  'id,type,title,slug,summary,day_number,cover_url,category:categories(id,name,slug),series:series(id,title,slug)'

export const RESOURCE_TYPES = ['guide', 'tool', 'download'] as const
export type ResourceType = (typeof RESOURCE_TYPES)[number]

export function parseResourceInput(body: Record<string, unknown>) {
  const type = RESOURCE_TYPES.includes(body.type as ResourceType)
    ? (body.type as ResourceType)
    : 'guide'
  const title = String(body.title || '').trim()
  if (title.length < 2 || title.length > 160) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Title must be between 2 and 160 characters')
  }

  const slug = slugify(String(body.slug || title))
  if (!slug) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Valid slug is required')
  }

  const dayRaw = body.day_number
  let day_number: number | null = null
  if (dayRaw !== undefined && dayRaw !== null && dayRaw !== '') {
    const parsed = Number(dayRaw)
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'day_number must be a positive integer')
    }
    day_number = parsed
  }

  const cover_url = body.cover_url ? String(body.cover_url).trim() : null
  if (cover_url && !isValidUrlOrPath(cover_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'cover_url must be an http(s) URL or root-relative path')
  }

  const external_url = body.external_url ? String(body.external_url).trim() : null
  if (external_url && !isValidHttpUrl(external_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'external_url must start with http:// or https://')
  }

  const download_url = body.download_url ? String(body.download_url).trim() : null
  if (download_url && !isValidHttpUrl(download_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'download_url must start with http:// or https://')
  }

  const steps = Array.isArray(body.steps)
    ? body.steps
        .map((s) => ({
          title: String((s as Record<string, unknown>)?.title || '').trim(),
          detail: String((s as Record<string, unknown>)?.detail || '').trim()
        }))
        .filter((s) => s.title || s.detail)
    : []

  const published = Boolean(body.published)
  return {
    type,
    title,
    slug,
    summary: String(body.summary || '').trim(),
    body: sanitizeHtml(String(body.body || '')),
    steps,
    category_id: body.category_id ? String(body.category_id) : null,
    series_id: body.series_id ? String(body.series_id) : null,
    day_number,
    cover_url,
    carousel_images: Array.isArray(body.carousel_images)
      ? body.carousel_images.map((u) => String(u).trim()).filter(Boolean)
      : [],
    seo_title: body.seo_title ? String(body.seo_title).trim().slice(0, 70) : null,
    seo_description: body.seo_description ? String(body.seo_description).trim().slice(0, 200) : null,
    og_image_url: body.og_image_url ? String(body.og_image_url).trim() : null,
    noindex: Boolean(body.noindex),
    external_url,
    download_url,
    published,
    published_at: published ? (body.published_at ? String(body.published_at) : new Date().toISOString()) : null
  }
}

export function parseBulkResourceInput(body: Record<string, unknown>) {
  const { ids, action } = body
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'No items selected')
  }
  if (!['publish', 'unpublish', 'delete'].includes(String(action))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid bulk action')
  }
  return {
    ids: ids.map((id) => String(id)),
    action: String(action) as 'publish' | 'unpublish' | 'delete'
  }
}
