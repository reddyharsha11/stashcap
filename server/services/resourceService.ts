import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import {
  RESOURCE_RELATED_SELECT,
  RESOURCE_SELECT,
  RESOURCE_TABLE,
  RESOURCE_TYPES,
  type ResourceType
} from '../models/resourceModel.js'

export interface PublicResourceFilters {
  type?: string
  category?: string
  series?: string
  day?: number
  q?: string
  sort?: string
  page: number
  limit: number
}

export async function listPublicResources(filters: PublicResourceFilters) {
  const db = getSupabaseAdmin()
  const from = (filters.page - 1) * filters.limit
  const to = from + filters.limit - 1

  let categoryId: string | null = null
  if (filters.category && filters.category !== 'all') {
    const { data: cat } = await db
      .from('categories')
      .select('id')
      .eq('slug', filters.category)
      .maybeSingle()
    if (!cat) {
      return { items: [], total: 0, page: filters.page, limit: filters.limit, totalPages: 0 }
    }
    categoryId = cat.id
  }

  let seriesId: string | null = null
  if (filters.series && filters.series !== 'all') {
    const { data: ser } = await db
      .from('series')
      .select('id')
      .eq('slug', filters.series)
      .maybeSingle()
    if (!ser) {
      return { items: [], total: 0, page: filters.page, limit: filters.limit, totalPages: 0 }
    }
    seriesId = ser.id
  }

  let query = db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT, { count: 'exact' })
    .eq('published', true)

  if (filters.sort === 'day') {
    query = query
      .order('day_number', { ascending: true, nullsFirst: false })
      .order('published_at', { ascending: false })
  } else {
    query = query
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
  }

  if (filters.type && RESOURCE_TYPES.includes(filters.type as ResourceType)) {
    query = query.eq('type', filters.type)
  }
  if (categoryId) query = query.eq('category_id', categoryId)
  if (seriesId) query = query.eq('series_id', seriesId)
  if (filters.day && filters.day >= 1) query = query.eq('day_number', filters.day)
  if (filters.q) {
    query = query.or(`title.ilike.%${filters.q}%,summary.ilike.%${filters.q}%`)
  }

  const { data, error, count } = await query.range(from, to)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)

  const total = count || 0
  return {
    items: data || [],
    total,
    page: filters.page,
    limit: filters.limit,
    totalPages: Math.ceil(total / filters.limit)
  }
}

export async function getPublicResourceBySlug(slug: string) {
  const db = getSupabaseAdmin()
  const { data: item, error } = await db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT)
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()

  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Resource not found')

  let relatedQuery = db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_RELATED_SELECT)
    .eq('published', true)
    .neq('id', item.id)
    .order('published_at', { ascending: false })
    .limit(3)

  if (item.series_id) {
    relatedQuery = relatedQuery.eq('series_id', item.series_id)
  } else {
    relatedQuery = relatedQuery.eq('type', item.type)
  }

  const { data: related } = await relatedQuery
  return { item, related: related || [] }
}

export async function listAdminResources(params: {
  type?: string
  published?: string
  series_id?: string
  q?: string
  sort: string
  dir: boolean
  page: number
  limit: number
}) {
  const db = getSupabaseAdmin()
  const from = (params.page - 1) * params.limit
  const to = from + params.limit - 1
  const validSort = ['updated_at', 'created_at', 'title', 'views_count', 'downloads_count', 'day_number'].includes(
    params.sort
  )
    ? params.sort
    : 'updated_at'

  let query = db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT, { count: 'exact' })
    .order(validSort, { ascending: params.dir })

  if (params.type && RESOURCE_TYPES.includes(params.type as ResourceType)) {
    query = query.eq('type', params.type)
  }
  if (params.published === 'true') query = query.eq('published', true)
  if (params.published === 'false') query = query.eq('published', false)
  if (params.series_id) query = query.eq('series_id', params.series_id)
  if (params.q) query = query.or(`title.ilike.%${params.q}%,summary.ilike.%${params.q}%`)

  const { data, error, count } = await query.range(from, to)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return { items: data || [], total: count || 0, page: params.page, limit: params.limit }
}

export async function getAdminResourceById(id: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(RESOURCE_TABLE)
    .select(RESOURCE_SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  if (!data) throw new ApiError(404, 'NOT_FOUND', 'Resource not found')
  return data
}

export async function createResource(payload: Record<string, unknown>, authorId: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(RESOURCE_TABLE)
    .insert({ ...payload, author_id: authorId })
    .select(RESOURCE_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function updateResource(id: string, payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(RESOURCE_TABLE)
    .update(payload)
    .eq('id', id)
    .select(RESOURCE_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function deleteResource(id: string) {
  const db = getSupabaseAdmin()
  const { error } = await db.from(RESOURCE_TABLE).delete().eq('id', id)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
}

export async function bulkUpdateResources(ids: string[], action: 'publish' | 'unpublish' | 'delete') {
  const db = getSupabaseAdmin()
  if (action === 'publish') {
    const { error } = await db
      .from(RESOURCE_TABLE)
      .update({ published: true, published_at: new Date().toISOString() })
      .in('id', ids)
    if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  } else if (action === 'unpublish') {
    const { error } = await db.from(RESOURCE_TABLE).update({ published: false }).in('id', ids)
    if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  } else {
    const { error } = await db.from(RESOURCE_TABLE).delete().in('id', ids)
    if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  }
}
