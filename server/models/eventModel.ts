import { ApiError } from '../utils/ApiError.js'

export const EVENT_TABLE = 'events'

export function parseEventInput(body: Record<string, unknown>) {
  const event_type = String(body.event_type || '')
  if (!['view', 'download', 'outbound_click'].includes(event_type)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid event_type')
  }
  return {
    event_type: event_type as 'view' | 'download' | 'outbound_click',
    resource_id: body.resource_id ? String(body.resource_id) : null,
    featured_id: body.featured_id ? String(body.featured_id) : null,
    path: String(body.path || '').slice(0, 300)
  }
}
