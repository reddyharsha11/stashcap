import { Router, type Request, type Response } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import rateLimit from 'express-rate-limit'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import { env } from '../config/env.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { escapeHtml, isValidSlug, renderWithMeta, toAbsoluteUrl, type PageMeta } from '../utils/seo.js'

const ogLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false
})

let sitemapCache: { xml: string; expiresAt: number } | null = null

async function getSiteSettingsSafe() {
  try {
    const db = getSupabaseAdmin()
    const { data } = await db
      .from('site_settings')
      .select('creator_name,hero_title,hero_subtitle,about_title,about_body,instagram_url,youtube_url,twitter_url,seo_title,seo_description,og_image_url')
      .eq('id', 1)
      .maybeSingle()
    return data
  } catch {
    return null
  }
}

function buildOrgJsonLd(settings: Awaited<ReturnType<typeof getSiteSettingsSafe>>) {
  const sameAs = [settings?.instagram_url, settings?.youtube_url, settings?.twitter_url].filter(
    (u): u is string => Boolean(u && /^https?:\/\//i.test(u))
  )
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Stashcap',
    url: env.siteUrl,
    logo: `${env.siteUrl}/stashcap-logo.png`,
    ...(sameAs.length > 0 ? { sameAs } : {})
  }
}

function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Stashcap',
    url: env.siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${env.siteUrl}/explore?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  }
}

export const seoRouter = Router()

seoRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain')
  if (!env.seoIndexingEnabled) {
    return res.send('User-agent: *\nDisallow: /\n')
  }
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api',
      'Disallow: /*?*',
      `Sitemap: ${env.siteUrl}/sitemap.xml`
    ].join('\n') + '\n'
  )
})

seoRouter.get('/sitemap.xml', async (_req, res) => {
  res.type('application/xml')
  if (!env.seoIndexingEnabled) {
    return res.send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>')
  }
  if (sitemapCache && Date.now() < sitemapCache.expiresAt) {
    res.set('Cache-Control', 'public, max-age=3600')
    return res.send(sitemapCache.xml)
  }

  const urls: Array<{ loc: string; lastmod?: string }> = [
    { loc: `${env.siteUrl}/` },
    { loc: `${env.siteUrl}/explore` },
    { loc: `${env.siteUrl}/work` },
    { loc: `${env.siteUrl}/about` }
  ]

  try {
    const db = getSupabaseAdmin()
    const [{ data: resources }, { data: series }] = await Promise.all([
      db.from('resources').select('slug,updated_at').eq('published', true).eq('noindex', false).limit(4000),
      db.from('series').select('slug,updated_at').eq('published', true).eq('noindex', false).limit(500)
    ])
    for (const r of resources || []) {
      urls.push({ loc: `${env.siteUrl}/explore/${r.slug}`, lastmod: r.updated_at })
    }
    for (const s of series || []) {
      urls.push({ loc: `${env.siteUrl}/work/${s.slug}`, lastmod: s.updated_at })
    }
  } catch {
    // Return static URLs if DB is unavailable
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}</url>`
    )
    .join('\n')}\n</urlset>`

  sitemapCache = { xml, expiresAt: Date.now() + 60 * 60 * 1000 }
  res.set('Cache-Control', 'public, max-age=3600')
  res.send(xml)
})

seoRouter.get('/feed.xml', async (_req, res) => {
  res.type('application/rss+xml')
  let itemsXml = ''
  try {
    const db = getSupabaseAdmin()
    const { data } = await db
      .from('resources')
      .select('title,slug,summary,published_at,created_at')
      .eq('published', true)
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(50)

    itemsXml = (data || [])
      .map((r) => {
        const link = `${env.siteUrl}/explore/${r.slug}`
        const pub = new Date(r.published_at || r.created_at).toUTCString()
        return `    <item><title>${escapeHtml(r.title)}</title><link>${escapeHtml(link)}</link><guid>${escapeHtml(link)}</guid><pubDate>${pub}</pubDate><description>${escapeHtml(r.summary || '')}</description></item>`
      })
      .join('\n')
  } catch {
    // Empty feed on DB error
  }

  res.set('Cache-Control', 'public, max-age=3600')
  res.send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>Stashcap</title>\n    <link>${escapeHtml(env.siteUrl)}</link>\n    <description>Creator tutorials, tools, and downloadable kits.</description>\n${itemsXml}\n  </channel>\n</rss>`
  )
})

seoRouter.get('/og/:slug.png', ogLimiter, async (req, res) => {
  const slug = String(req.params.slug || '')
  const fallbackPath = path.resolve(process.cwd(), 'client/public/hero-pc-img.png')

  const sendFallback = () => {
    res.set('Cache-Control', 'public, max-age=86400')
    if (fs.existsSync(fallbackPath)) return res.sendFile(fallbackPath)
    return res.status(404).end()
  }

  if (!isValidSlug(slug)) return sendFallback()

  let title = 'Stashcap'
  let badge = 'RESOURCE'
  try {
    const db = getSupabaseAdmin()
    const { data } = await db
      .from('resources')
      .select('title,type,cover_url')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle()

    if (!data) return sendFallback()
    title = String(data.title || 'Stashcap').slice(0, 72)
    badge = String(data.type || 'resource').toUpperCase()
  } catch {
    return sendFallback()
  }

  try {
    const svg = await satori(
      {
        type: 'div',
        props: {
          style: {
            width: '1200px',
            height: '630px',
            backgroundColor: '#1447E6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '48px',
            fontFamily: 'sans-serif'
          },
          children: {
            type: 'div',
            props: {
              style: {
                width: '100%',
                height: '100%',
                backgroundColor: '#F3F6FD',
                borderRadius: '32px',
                border: '6px solid #0B1B55',
                padding: '56px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              },
              children: [
                {
                  type: 'div',
                  props: {
                    style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
                    children: [
                      {
                        type: 'div',
                        props: {
                          style: { fontSize: '32px', fontWeight: 700, color: '#0B1B55' },
                          children: 'Stashcap'
                        }
                      },
                      {
                        type: 'div',
                        props: {
                          style: {
                            backgroundColor: '#6CF07A',
                            color: '#0B1B55',
                            padding: '10px 22px',
                            borderRadius: '999px',
                            fontSize: '22px',
                            fontWeight: 700
                          },
                          children: badge
                        }
                      }
                    ]
                  }
                },
                {
                  type: 'div',
                  props: {
                    style: { fontSize: '58px', fontWeight: 700, color: '#0B1B55', lineHeight: 1.12 },
                    children: title
                  }
                },
                {
                  type: 'div',
                  props: {
                    style: { fontSize: '24px', color: '#1447E6', fontWeight: 600 },
                    children: 'Save it. Press play. Try it.'
                  }
                }
              ]
            }
          }
        }
      } as Parameters<typeof satori>[0],
      { width: 1200, height: 630, fonts: [] }
    )

    const png = new Resvg(svg).render().asPng()
    const etag = `"${crypto.createHash('sha1').update(png).digest('hex')}"`
    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
      ETag: etag
    })
    return res.send(png)
  } catch {
    return sendFallback()
  }
})

export function createSsrMetaHandler(distDir: string) {
  let cachedTemplate: string | null = null
  const getTemplate = () => {
    if (cachedTemplate) return cachedTemplate
    const distHtml = path.join(distDir, 'index.html')
    const devHtml = path.resolve(process.cwd(), 'client/index.html')
    const target = fs.existsSync(distHtml) ? distHtml : devHtml
    cachedTemplate = fs.readFileSync(target, 'utf8')
    return cachedTemplate
  }

  return async (req: Request, res: Response) => {
    const template = getTemplate()
    const reqPath = req.path
    const settings = await getSiteSettingsSafe()
    const baseOrg = buildOrgJsonLd(settings)
    const baseSite = buildWebsiteJsonLd()

    if (reqPath.startsWith('/admin')) {
      return res.send(
        renderWithMeta(template, {
          title: 'Stashcap Studio',
          description: 'Stashcap creator studio.',
          canonical: `${env.siteUrl}${reqPath}`,
          robots: 'noindex, nofollow',
          ogType: 'website',
          ogImage: '/hero-pc-img.png'
        })
      )
    }

    if (reqPath === '/') {
      return res.send(
        renderWithMeta(template, {
          title: settings?.seo_title || 'Stashcap — Save it. Press play. Try it.',
          description:
            settings?.seo_description ||
            'Tutorials, tools, and downloadable kits shared on Instagram—organised so you can find and use them.',
          canonical: `${env.siteUrl}/`,
          robots: 'index, follow',
          ogType: 'website',
          ogImage: settings?.og_image_url || '/hero-pc-img.png',
          jsonLd: [baseOrg, baseSite]
        })
      )
    }

    if (reqPath === '/explore') {
      const hasFilters = Object.keys(req.query).length > 0
      return res.send(
        renderWithMeta(template, {
          title: 'Explore Resources | Stashcap',
          description: 'Browse creator tutorials, tools, and downloadable kits filterable by series, day, and category.',
          canonical: `${env.siteUrl}/explore`,
          robots: hasFilters ? 'noindex, follow' : 'index, follow',
          ogType: 'website',
          ogImage: '/hero-pc-img.png',
          jsonLd: [
            baseOrg,
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: 'Explore Resources',
              url: `${env.siteUrl}/explore`
            }
          ]
        })
      )
    }

    if (reqPath.startsWith('/explore/')) {
      const slug = reqPath.slice('/explore/'.length)
      if (!isValidSlug(slug)) {
        return res.status(404).send(
          renderWithMeta(template, {
            title: 'Page Not Found | Stashcap',
            description: 'The requested resource could not be found.',
            canonical: `${env.siteUrl}/explore`,
            robots: 'noindex, follow',
            ogType: 'website',
            ogImage: '/hero-pc-img.png'
          })
        )
      }

      try {
        const db = getSupabaseAdmin()
        const { data: item } = await db
          .from('resources')
          .select('title,slug,summary,type,cover_url,carousel_images,published_at,updated_at,seo_title,seo_description,og_image_url,noindex,category:categories(name)')
          .eq('slug', slug)
          .eq('published', true)
          .maybeSingle()

        if (!item) {
          return res.status(404).send(
            renderWithMeta(template, {
              title: 'Resource Not Found | Stashcap',
              description: 'The requested resource could not be found.',
              canonical: `${env.siteUrl}/explore`,
              robots: 'noindex, follow',
              ogType: 'website',
              ogImage: '/hero-pc-img.png'
            })
          )
        }

        const catName = Array.isArray(item.category) ? item.category[0]?.name : (item.category as { name?: string } | null)?.name
        const meta: PageMeta = {
          title: item.seo_title || `${item.title} – Free ${item.type} | Stashcap`.slice(0, 60),
          description: item.seo_description || item.summary || `Free ${item.type} on Stashcap.`,
          canonical: `${env.siteUrl}/explore/${item.slug}`,
          robots: item.noindex ? 'noindex, follow' : 'index, follow',
          ogType: 'article',
          ogImage: item.og_image_url || `/og/${item.slug}.png`,
          publishedTime: item.published_at,
          modifiedTime: item.updated_at,
          section: catName || null,
          jsonLd: [
            baseOrg,
            {
              '@context': 'https://schema.org',
              '@type': 'CreativeWork',
              headline: item.title,
              description: item.summary || undefined,
              image: item.cover_url ? [toAbsoluteUrl(item.cover_url)] : [`${env.siteUrl}/og/${item.slug}.png`],
              datePublished: item.published_at || undefined,
              dateModified: item.updated_at || undefined,
              isAccessibleForFree: true,
              publisher: { '@type': 'Organization', name: 'Stashcap', url: env.siteUrl }
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${env.siteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Explore', item: `${env.siteUrl}/explore` },
                { '@type': 'ListItem', position: 3, name: item.title, item: `${env.siteUrl}/explore/${item.slug}` }
              ]
            }
          ]
        }
        return res.send(renderWithMeta(template, meta))
      } catch {
        // Fall through to 404 on error
      }
    }

    if (reqPath === '/work' || reqPath.startsWith('/work/')) {
      return res.send(
        renderWithMeta(template, {
          title: 'Series & Work | Stashcap',
          description: 'Day-by-day creator series, workflows, and curated resources.',
          canonical: `${env.siteUrl}${reqPath}`,
          robots: 'index, follow',
          ogType: 'website',
          ogImage: '/hero-pc-img.png',
          jsonLd: [baseOrg]
        })
      )
    }

    if (reqPath === '/about') {
      return res.send(
        renderWithMeta(template, {
          title: 'About | Stashcap',
          description: settings?.about_body || 'About Stashcap and the creator behind it.',
          canonical: `${env.siteUrl}/about`,
          robots: 'index, follow',
          ogType: 'website',
          ogImage: '/creator-img.png',
          jsonLd: [
            baseOrg,
            {
              '@context': 'https://schema.org',
              '@type': 'Person',
              name: settings?.creator_name || 'Likith',
              url: `${env.siteUrl}/about`
            }
          ]
        })
      )
    }

    return res.status(404).send(
      renderWithMeta(template, {
        title: '404 — Page Not Found | Stashcap',
        description: 'The requested page could not be found.',
        canonical: `${env.siteUrl}/`,
        robots: 'noindex, follow',
        ogType: 'website',
        ogImage: '/hero-pc-img.png'
      })
    )
  }
}
