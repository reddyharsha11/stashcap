import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { CATEGORY_SELECT, CATEGORY_TABLE } from '../models/categoryModel.js'
import { RESOURCE_TABLE } from '../models/resourceModel.js'

export async function listCategories() {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(CATEGORY_TABLE)
    .select(CATEGORY_SELECT)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function createCategory(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(CATEGORY_TABLE)
    .insert(payload)
    .select(CATEGORY_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function updateCategory(id: string, payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(CATEGORY_TABLE)
    .update(payload)
    .eq('id', id)
    .select(CATEGORY_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function deleteCategory(id: string) {
  const db = getSupabaseAdmin()
  const { count } = await db
    .from(RESOURCE_TABLE)
    .select('*', { count: 'exact', head: true })
    .eq('category_id', id)

  if ((count || 0) > 0) {
    throw new ApiError(409, 'CATEGORY_IN_USE', `Cannot delete: ${count} resource(s) still use this category.`)
  }
  const { error } = await db.from(CATEGORY_TABLE).delete().eq('id', id)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
}
