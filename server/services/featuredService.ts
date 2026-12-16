import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { FEATURED_SELECT, FEATURED_TABLE } from '../models/featuredModel.js'

export async function listPublicFeatured() {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(FEATURED_TABLE)
    .select(FEATURED_SELECT)
    .eq('visible', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function listAdminFeatured() {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(FEATURED_TABLE)
    .select(FEATURED_SELECT)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function createFeatured(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(FEATURED_TABLE)
    .insert(payload)
    .select(FEATURED_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function updateFeatured(id: string, payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(FEATURED_TABLE)
    .update(payload)
    .eq('id', id)
    .select(FEATURED_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function deleteFeatured(id: string) {
  const db = getSupabaseAdmin()
  const { error } = await db.from(FEATURED_TABLE).delete().eq('id', id)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
}
