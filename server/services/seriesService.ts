import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { SERIES_SELECT, SERIES_TABLE } from '../models/seriesModel.js'
import { RESOURCE_SELECT, RESOURCE_TABLE } from '../models/resourceModel.js'

export async function listPublicSeries(includeResources = false) {
  const db = getSupabaseAdmin()
  const { data: seriesList, error } = await db
    .from(SERIES_TABLE)
    .select(SERIES_SELECT)
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  const items = seriesList || []

  if (!includeResources || items.length === 0) {
    return items
  }

  const seriesIds = items.map((s) => s.id)
  const { data: resources, error: resErr } = await db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT)
    .eq('published', true)
    .in('series_id', seriesIds)
    .order('day_number', { ascending: true, nullsFirst: false })
    .order('published_at', { ascending: false })

  if (resErr) throw new ApiError(500, 'DB_ERROR', resErr.message)

  return items.map((s) => ({
    ...s,
    resources: (resources || []).filter((r) => r.series_id === s.id)
  }))
}

export async function getPublicSeriesBySlug(slug: string) {
  const db = getSupabaseAdmin()
  const { data: series, error } = await db
    .from(SERIES_TABLE)
    .select(SERIES_SELECT)
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()

  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  if (!series) throw new ApiError(404, 'NOT_FOUND', 'Series not found')

  const { data: resources, error: resErr } = await db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT)
    .eq('series_id', series.id)
    .eq('published', true)
    .order('day_number', { ascending: true, nullsFirst: false })
    .order('published_at', { ascending: false })

  if (resErr) throw new ApiError(500, 'DB_ERROR', resErr.message)
  return { series, resources: resources || [] }
}

export async function listAdminSeries(q?: string) {
  const db = getSupabaseAdmin()
  let query = db
    .from(SERIES_TABLE)
    .select(SERIES_SELECT)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`)
  const { data, error } = await query
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function getAdminSeriesById(id: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db.from(SERIES_TABLE).select(SERIES_SELECT).eq('id', id).maybeSingle()
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  if (!data) throw new ApiError(404, 'NOT_FOUND', 'Series not found')
  return data
}

export async function createSeries(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db.from(SERIES_TABLE).insert(payload).select(SERIES_SELECT).single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function updateSeries(id: string, payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(SERIES_TABLE)
    .update(payload)
    .eq('id', id)
    .select(SERIES_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function deleteSeries(id: string) {
  const db = getSupabaseAdmin()
  const { count } = await db
    .from(RESOURCE_TABLE)
    .select('*', { count: 'exact', head: true })
    .eq('series_id', id)

  if ((count || 0) > 0) {
    throw new ApiError(409, 'SERIES_IN_USE', `Cannot delete: ${count} resource(s) belong to this series.`)
  }
  const { error } = await db.from(SERIES_TABLE).delete().eq('id', id)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
}
