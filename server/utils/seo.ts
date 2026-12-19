import { env } from '../config/env.js'

export interface PageMeta {
  title: string
  description: string
  canonical: string
  robots: string
  ogType: 'website' | 'article'
  ogImage: string
  ogImageAlt?: string
  publishedTime?: string | null
  modifiedTime?: string | null
  section?: string | null
  tags?: string[]
  jsonLd?: Record<string, unknown>[]
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c')
}

export function truncateAtWord(text: string, maxLen = 158): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  const sliced = clean.slice(0, maxLen - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9-]{1,120}$/.test(slug)
}

export function toAbsoluteUrl(urlOrPath: string): string {
  if (!urlOrPath) return `${env.siteUrl}/hero-pc-img.png`
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath
  const path = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`
  return `${env.siteUrl}${path}`
}

export function buildHeadTags(meta: PageMeta): string {
  const robots = env.seoIndexingEnabled ? meta.robots : 'noindex, nofollow'
  const lines: string[] = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(truncateAtWord(meta.description, 160))}" />`,
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="Stashcap RSS Feed" href="${escapeHtml(env.siteUrl)}/feed.xml" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:site_name" content="Stashcap" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(truncateAtWord(meta.description, 160))}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(toAbsoluteUrl(meta.ogImage))}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.ogImageAlt || meta.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(truncateAtWord(meta.description, 160))}" />`,
    `<meta name="twitter:image" content="${escapeHtml(toAbsoluteUrl(meta.ogImage))}" />`
  ]

  if (meta.ogType === 'article') {
    if (meta.publishedTime) {
      lines.push(`<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />`)
    }
    if (meta.modifiedTime) {
      lines.push(`<meta property="article:modified_time" content="${escapeHtml(meta.modifiedTime)}" />`)
    }
    if (meta.section) {
      lines.push(`<meta property="article:section" content="${escapeHtml(meta.section)}" />`)
    }
    for (const tag of meta.tags || []) {
      lines.push(`<meta property="article:tag" content="${escapeHtml(tag)}" />`)
    }
  }

  for (const ld of meta.jsonLd || []) {
    lines.push(`<script type="application/ld+json">${safeJsonLd(ld)}</script>`)
  }

  return lines.join('\n    ')
}

export function renderWithMeta(template: string, meta: PageMeta): string {
  return template.replace('<!--app-head-->', buildHeadTags(meta))
}
