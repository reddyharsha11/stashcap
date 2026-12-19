# Stashcap SEO, Social & Brand Metadata

## Architecture
Stashcap is a client-side React + Vite SPA served by Express (`server/app.ts`). Because social scrapers (WhatsApp, Instagram DMs, Telegram, LinkedIn, X) do not execute JavaScript, Express intercepts public page requests via `createSsrMetaHandler()` in `server/routes/seo.ts` and injects per-page `<title>`, `<meta>`, Open Graph, Twitter Card, and JSON-LD tags into `<!--app-head-->` in `index.html` before sending the HTML.

- **Security**:
  - `helmet` is enabled with `crossOriginResourcePolicy: { policy: 'cross-origin' }` so OG images can be fetched by scrapers.
  - Only `published = true` resources and series are queried for metadata, sitemaps, feeds, and OG images.
  - All HTML attributes are escaped via `escapeHtml()`, and JSON-LD is serialized with `safeJsonLd()` (replacing `<` with `\u003c`).
  - `/admin/*` and `/api/*` are `noindex, nofollow` and disallowed in `robots.txt`.

## Environment Variables
- `SITE_URL` (e.g. `https://stashcap.com`, no trailing slash): Used for canonical URLs, OG URLs, `sitemap.xml`, `robots.txt`, and `feed.xml`.
- `SEO_INDEXING_ENABLED` (`true` or `false`): Set to `false` on staging/preview to serve `Disallow: /` in `robots.txt` and `noindex, nofollow` on all pages.

## Routes
- `GET /robots.txt` — Crawl rules + `Sitemap:` URL
- `GET /sitemap.xml` — Dynamic XML sitemap (cached 1h) of published resources, series, and static pages
- `GET /feed.xml` — RSS 2.0 feed of the latest 50 published resources
- `GET /og/:slug.png` — Dynamic 1200×630 PNG OG image (`satori` + `@resvg/resvg-js`, cached 24h + ETag)

## Post-Deploy Checklist
1. Set `SITE_URL` and `SEO_INDEXING_ENABLED=true` in production `.env`.
2. Run `supabase/migrations/008_seo_metadata.sql` in Supabase SQL Editor.
3. Submit `${SITE_URL}/sitemap.xml` in Google Search Console.
4. Test a shared resource URL in Facebook Sharing Debugger, LinkedIn Post Inspector, and Google Rich Results Test.
