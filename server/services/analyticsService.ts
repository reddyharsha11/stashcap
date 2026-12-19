import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'

export async function getOverviewStats() {
  const db = getSupabaseAdmin()
  const [
    { count: totalResources },
    { count: totalSeries },
    { count: draftCount },
    { count: featuredCount },
    { data: recentEdits },
    { data: topViews },
    { data: topDownloads }
  ] = await Promise.all([
    db.from('resources').select('*', { count: 'exact', head: true }),
    db.from('series').select('*', { count: 'exact', head: true }),
    db.from('resources').select('*', { count: 'exact', head: true }).eq('published', false),
    db.from('featured').select('*', { count: 'exact', head: true }),
    db
      .from('resources')
      .select('id,title,type,published,updated_at')
      .order('updated_at', { ascending: false })
      .limit(5),
    db
      .from('resources')
      .select('id,title,type,views_count')
      .order('views_count', { ascending: false })
      .limit(5),
    db
      .from('resources')
      .select('id,title,type,downloads_count')
      .order('downloads_count', { ascending: false })
      .limit(5)
  ])

  return {
    totals: {
      resources: totalResources || 0,
      series: totalSeries || 0,
      drafts: draftCount || 0,
      featured: featuredCount || 0
    },
    recentEdits: recentEdits || [],
    topViews: topViews || [],
    topDownloads: topDownloads || []
  }
}

export async function getAnalyticsSummary(days: number) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from('events')
    .select('event_type, created_at, path')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1000)

  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  const rows = data || []
  return {
    days,
    summary: {
      views: rows.filter((r) => r.event_type === 'view').length,
      downloads: rows.filter((r) => r.event_type === 'download').length,
      outbound_clicks: rows.filter((r) => r.event_type === 'outbound_click').length
    },
    recent: rows.slice(0, 50)
  }
}

export async function getEnterpriseAnalytics(days: number) {
  const safeDays = Math.min(90, Math.max(1, Number(days) || 30))
  const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString()
  const db = getSupabaseAdmin()

  const [{ data: events, error }, { data: resources }] = await Promise.all([
    db
      .from('events')
      .select('event_type,path,visitor_id,is_returning,source_platform,utm_source,utm_medium,utm_campaign,section,cta_label,resource_id,created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(5000),
    db.from('resources').select('id,title,slug,type,views_count,downloads_count').order('views_count', { ascending: false }).limit(50)
  ])

  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  const rows = events || []

  const visitors = new Set<string>()
  const returningVisitors = new Set<string>()
  const sourceMap = new Map<string, number>()
  const campaignMap = new Map<string, { campaign: string; source: string; medium: string; count: number }>()
  const pageMap = new Map<string, number>()
  const sectionMap = new Map<string, number>()
  const dailyMap = new Map<string, { date: string; views: number; downloads: number; clicks: number }>()

  let views = 0
  let previews = 0
  let downloads = 0
  let ctaClicks = 0

  for (const r of rows) {
    if (r.visitor_id) {
      visitors.add(r.visitor_id)
      if (r.is_returning) returningVisitors.add(r.visitor_id)
    }
    if (r.event_type === 'view') views++
    else if (r.event_type === 'preview') previews++
    else if (r.event_type === 'download') downloads++
    else if (r.event_type === 'cta_click' || r.event_type === 'outbound_click') ctaClicks++

    const src = r.source_platform || 'Direct'
    sourceMap.set(src, (sourceMap.get(src) || 0) + 1)

    if (r.utm_campaign) {
      const key = `${r.utm_campaign}|${r.utm_source || ''}|${r.utm_medium || ''}`
      const cur = campaignMap.get(key) || {
        campaign: r.utm_campaign,
        source: r.utm_source || '-',
        medium: r.utm_medium || '-',
        count: 0
      }
      cur.count++
      campaignMap.set(key, cur)
    }

    const p = r.path || '/'
    pageMap.set(p, (pageMap.get(p) || 0) + 1)

    if (r.section || r.cta_label) {
      const secKey = `${r.section || 'General'}${r.cta_label ? ` · ${r.cta_label}` : ''}`
      sectionMap.set(secKey, (sectionMap.get(secKey) || 0) + 1)
    }

    const day = String(r.created_at).slice(0, 10)
    const d = dailyMap.get(day) || { date: day, views: 0, downloads: 0, clicks: 0 }
    if (r.event_type === 'view' || r.event_type === 'preview') d.views++
    else if (r.event_type === 'download') d.downloads++
    else d.clicks++
    dailyMap.set(day, d)
  }

  return {
    days: safeDays,
    summary: {
      totalEvents: rows.length,
      uniqueVisitors: visitors.size,
      returningVisitors: returningVisitors.size,
      newVisitors: Math.max(0, visitors.size - returningVisitors.size),
      views,
      previews,
      downloads,
      ctaClicks,
      conversionRate: views > 0 ? Number(((downloads / views) * 100).toFixed(1)) : 0
    },
    bySource: Array.from(sourceMap.entries()).map(([platform, count]) => ({ platform, count })).sort((a, b) => b.count - a.count),
    byCampaign: Array.from(campaignMap.values()).sort((a, b) => b.count - a.count),
    byPage: Array.from(pageMap.entries()).map(([path, count]) => ({ path, count })).sort((a, b) => b.count - a.count).slice(0, 15),
    bySection: Array.from(sectionMap.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 15),
    byResource: resources || [],
    dailySeries: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))
  }
}
