import { getSupabaseAdmin } from '../config/supabase.js'
import { ApiError } from '../utils/ApiError.js'
import { EVENT_TABLE } from '../models/eventModel.js'
import { RESOURCE_TABLE } from '../models/resourceModel.js'

export async function recordEvent(payload: {
  event_type: 'view' | 'download' | 'outbound_click'
  resource_id: string | null
  featured_id: string | null
  path: string
}) {
  const db = getSupabaseAdmin()
  const { error } = await db.from(EVENT_TABLE).insert(payload)
  if (error) throw new ApiError(500, 'DB_ERROR', error.message)

  if (payload.resource_id && (payload.event_type === 'view' || payload.event_type === 'download')) {
    const col = payload.event_type === 'view' ? 'views_count' : 'downloads_count'
    const { data: current } = await db
      .from(RESOURCE_TABLE)
      .select(col)
      .eq('id', payload.resource_id)
      .maybeSingle()

    if (current) {
      await db
        .from(RESOURCE_TABLE)
        .update({ [col]: Number(current[col as keyof typeof current] || 0) + 1 })
        .eq('id', payload.resource_id)
    }
  }
}
