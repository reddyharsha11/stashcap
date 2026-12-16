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
