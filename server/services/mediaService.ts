import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { MEDIA_SELECT, MEDIA_TABLE } from '../models/mediaModel.js'

export async function listMedia() {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(MEDIA_TABLE)
    .select(MEDIA_SELECT)
    .order('created_at', { ascending: false })
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
  return data || []
}

export async function createSignedUpload(filename: string, bucket: 'media' | 'downloads') {
  const safeName = filename.replace(/[^\w.-]/g, '_')
  const storagePath = `${Date.now()}-${safeName}`

  const db = getSupabaseAdmin()
  const store = db.storage.from(bucket)
  const { data, error } = await store.createSignedUploadUrl(storagePath)
  if (error) throw new ApiError(500, 'STORAGE_ERROR', error.message)

  const publicUrl = store.getPublicUrl(storagePath).data.publicUrl
  return { bucket, path: storagePath, token: data.token, publicUrl }
}

export async function createMediaRecord(payload: Record<string, unknown>, uploadedBy: string) {
  const db = getSupabaseAdmin()
  const { data, error } = await db
    .from(MEDIA_TABLE)
    .insert({ ...payload, uploaded_by: uploadedBy })
    .select(MEDIA_SELECT)
    .single()
  if (error) throw new ApiError(400, 'DB_ERROR', error.message)
  return data
}

export async function deleteMedia(id: string) {
  const db = getSupabaseAdmin()
  const { data: item } = await db.from(MEDIA_TABLE).select('*').eq('id', id).maybeSingle()
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Media not found')

  const bucket = String(item.public_url).includes('/downloads/') ? 'downloads' : 'media'
  await db.storage.from(bucket).remove([item.storage_path])
  const { error } = await db.from(MEDIA_TABLE).delete().eq('id', id)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)
}
