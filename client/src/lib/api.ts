import { createClient } from '@supabase/supabase-js'
import DOMPurify from 'dompurify'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null

export interface Category {
  id: string
  name: string
  slug: string
  description: string
  sort_order: number
}

export interface Series {
  id: string
  title: string
  slug: string
  description: string
  cover_url: string | null
  sort_order: number
  published: boolean
  resources?: Resource[]
}

export interface ResourceStep {
  title: string
  detail: string
}

export interface Resource {
  id: string
  type: 'guide' | 'tool' | 'download'
  title: string
  slug: string
  summary: string
  body: string
  steps: ResourceStep[]
  category_id: string | null
  category?: { id: string; name: string; slug: string } | null
  series_id: string | null
  series?: { id: string; title: string; slug: string } | null
  day_number: number | null
  cover_url: string | null
  external_url: string | null
  download_url: string | null
  published: boolean
  published_at: string | null
  views_count: number
  downloads_count: number
  created_at: string
  updated_at: string
}

export interface FeaturedPost {
  id: string
  title: string
  caption: string
  post_url: string
  thumbnail_url: string | null
  media_type: 'reel' | 'carousel' | 'post'
  sort_order: number
  visible: boolean
}

export interface SiteSettings {
  id: number
  creator_name: string
  instagram_handle: string
  instagram_url: string
  youtube_url: string
  twitter_url: string
  about_title: string
  about_body: string
  about_tags: string[]
  seo_title: string
  seo_description: string
  og_image_url: string
  about_likith_instagram_handle?: string
  about_likith_instagram_url?: string
  about_harsha_linkedin_url?: string
  about_likith_portrait?: string
  about_harsha_portrait?: string
  about_likith_title?: string
  about_harsha_title?: string
}

export interface HeroSettings {
  id: number
  headline: string
  highlight_word: string
  description: string
  primary_cta_label: string
  primary_cta_href: string
  secondary_cta_label: string
  secondary_cta_href: string
  desktop_video_url: string
  mobile_video_url: string
  poster_url: string
}

export function sanitize(html: string): string {
  return DOMPurify.sanitize(html || '')
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || 'Request failed')
  return data as T
}

export async function adminFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    }
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || 'Admin request failed')
  return data as T
}

export function trackEvent(payload: {
  event_type: 'view' | 'download' | 'outbound_click'
  resource_id?: string
  featured_id?: string
  path?: string
}) {
  fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, path: payload.path || window.location.pathname })
  }).catch(() => {})
}
