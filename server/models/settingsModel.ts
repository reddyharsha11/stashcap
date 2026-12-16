import { ApiError } from '../utils/ApiError.js'
import { isValidHttpUrl, isValidUrlOrPath } from '../utils/sanitize.js'

export const SETTINGS_TABLE = 'settings'
export const HERO_SETTINGS_TABLE = 'hero_settings'

export function parsePagesSettingsInput(body: Record<string, unknown>) {
  const instagram_url = String(body.instagram_url || '').trim()
  const youtube_url = String(body.youtube_url || '').trim()
  const twitter_url = String(body.twitter_url || '').trim()
  if (instagram_url && !isValidHttpUrl(instagram_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'instagram_url must start with http:// or https://')
  }
  if (youtube_url && !isValidHttpUrl(youtube_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'youtube_url must start with http:// or https://')
  }
  if (twitter_url && !isValidHttpUrl(twitter_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'twitter_url must start with http:// or https://')
  }

  const about_tags = Array.isArray(body.about_tags)
    ? body.about_tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
    : []

  return {
    instagram_handle: String(body.instagram_handle || '').trim().replace(/^@/, ''),
    instagram_url,
    youtube_url,
    twitter_url,
    about_title: String(body.about_title || '').trim(),
    about_body: String(body.about_body || '').trim(),
    about_tags
  }
}

export function parseGeneralSettingsInput(body: Record<string, unknown>) {
  const og_image_url = String(body.og_image_url || '/hero-poster.jpg').trim()
  if (og_image_url && !isValidUrlOrPath(og_image_url)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'og_image_url must be a URL or root-relative path')
  }
  return {
    creator_name: String(body.creator_name || 'LIKITH').trim(),
    seo_title: String(body.seo_title || '').trim(),
    seo_description: String(body.seo_description || '').trim(),
    og_image_url
  }
}

export function parseHeroSettingsInput(body: Record<string, unknown>) {
  const headline = String(body.headline || '').trim()
  if (headline.length < 2 || headline.length > 160) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Headline must be between 2 and 160 characters')
  }
  return {
    headline,
    highlight_word: String(body.highlight_word || '').trim(),
    description: String(body.description || '').trim(),
    primary_cta_label: String(body.primary_cta_label || 'Explore Resources').trim(),
    primary_cta_href: String(body.primary_cta_href || '/explore').trim(),
    secondary_cta_label: String(body.secondary_cta_label || 'About the Creator').trim(),
    secondary_cta_href: String(body.secondary_cta_href || '/about').trim(),
    desktop_video_url: String(body.desktop_video_url || '').trim(),
    mobile_video_url: String(body.mobile_video_url || '').trim(),
    poster_url: String(body.poster_url || '').trim()
  }
}
