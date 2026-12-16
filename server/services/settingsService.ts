import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { HERO_SETTINGS_TABLE, SETTINGS_TABLE } from '../models/settingsModel.js'

export async function getPublicSettings() {
  const db = getSupabaseAdmin()
  const [{ data: settings, error: sErr }, { data: hero, error: hErr }] = await Promise.all([
    db.from(SETTINGS_TABLE).select('*').eq('id', 1).maybeSingle(),
    db.from(HERO_SETTINGS_TABLE).select('*').eq('id', 1).maybeSingle()
  ])
  if (sErr) throw new ApiError(500, 'DB_ERROR', sErr.message)
  if (hErr) throw new ApiError(500, 'DB_ERROR', hErr.message)
  return { settings: settings || null, hero: hero || null }
}

export async function updatePagesSettings(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(SETTINGS_TABLE)
    .update(payload)
    .eq('id', 1)
    .select('*')
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function updateGeneralSettings(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(SETTINGS_TABLE)
    .update(payload)
    .eq('id', 1)
    .select('*')
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function getHeroSettings() {
  const db = getSupabaseAdmin()
  const { data, error } = await db.from(HERO_SETTINGS_TABLE).select('*').eq('id', 1).maybeSingle()
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || null
}

export async function updateHeroSettings(payload: Record<string, unknown>) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(HERO_SETTINGS_TABLE)
    .update(payload)
    .eq('id', 1)
    .select('*')
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}
