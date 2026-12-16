import { ApiError } from '../utils/ApiError.js'

export const MEDIA_TABLE = 'media'
export const MEDIA_SELECT = '*'
export const ALLOWED_MIME_PREFIXES = ['image/', 'application/pdf', 'application/zip', 'video/mp4', 'video/webm']
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024 // 25 MB

export function parseMediaSignInput(body: Record<string, unknown>) {
  const filename = String(body.filename || '').trim()
  const mime_type = String(body.mime_type || '').trim()
  const size_bytes = Number(body.size_bytes) || 0
  const bucket = body.bucket === 'downloads' ? 'downloads' : 'media'

  if (!filename || !mime_type) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'filename and mime_type are required')
  }
  if (!ALLOWED_MIME_PREFIXES.some((p) => mime_type.startsWith(p))) {
    throw new ApiError(400, 'INVALID_FILE_TYPE', 'Unsupported file type')
  }
  if (size_bytes > MAX_UPLOAD_BYTES) {
    throw new ApiError(400, 'FILE_TOO_LARGE', 'File exceeds 25 MB limit')
  }
  return { filename, mime_type, size_bytes, bucket }
}

export function parseMediaCreateInput(body: Record<string, unknown>) {
  const filename = String(body.filename || '').trim()
  const storage_path = String(body.storage_path || '').trim()
  const public_url = String(body.public_url || '').trim()
  if (!filename || !storage_path || !public_url) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'filename, storage_path, and public_url are required')
  }
  return {
    filename,
    storage_path,
    public_url,
    mime_type: String(body.mime_type || 'application/octet-stream'),
    size_bytes: Number(body.size_bytes) || 0
  }
}
