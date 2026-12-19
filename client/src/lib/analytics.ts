export type AnalyticsEventType = 'view' | 'preview' | 'download' | 'outbound_click' | 'cta_click'

interface Attribution {
  source_platform: string
  referrer_host: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_term: string
  utm_content: string
}

const VISITOR_KEY = 'stashcap_vid'
const ATTR_KEY = 'stashcap_attr'

function getVisitorInfo(): { visitor_id: string; is_returning: boolean } {
  try {
    const existing = localStorage.getItem(VISITOR_KEY)
    if (existing) return { visitor_id: existing, is_returning: true }
    const created = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(VISITOR_KEY, created)
    return { visitor_id: created, is_returning: false }
  } catch {
    return { visitor_id: 'anon', is_returning: false }
  }
}

function detectPlatform(utmSource: string, refHost: string): string {
  const s = `${utmSource} ${refHost}`.toLowerCase()
  if (s.includes('instagram') || s.includes('ig')) return 'Instagram'
  if (s.includes('facebook') || s.includes('fb')) return 'Facebook'
  if (s.includes('linkedin')) return 'LinkedIn'
  if (s.includes('twitter') || s.includes('t.co') || s.includes('x.com')) return 'X (Twitter)'
  if (s.includes('whatsapp') || s.includes('wa.me')) return 'WhatsApp'
  if (s.includes('youtube') || s.includes('youtu.be')) return 'YouTube'
  if (s.includes('google')) return 'Google Search'
  if (s.includes('bing') || s.includes('duckduckgo') || s.includes('yahoo')) return 'Other Search'
  if (refHost && refHost !== window.location.host) return 'Referral'
  return 'Direct'
}

export function getAttribution(): Attribution {
  const params = new URLSearchParams(window.location.search)
  const utm_source = params.get('utm_source') || ''
  const utm_medium = params.get('utm_medium') || ''
  const utm_campaign = params.get('utm_campaign') || ''
  const utm_term = params.get('utm_term') || ''
  const utm_content = params.get('utm_content') || ''

  let referrer_host = ''
  try {
    if (document.referrer) referrer_host = new URL(document.referrer).host
  } catch {
    referrer_host = ''
  }

  if (utm_source || utm_campaign || referrer_host) {
    const fresh: Attribution = {
      source_platform: detectPlatform(utm_source, referrer_host),
      referrer_host,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_term,
      utm_content
    }
    try {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(fresh))
    } catch {}
    return fresh
  }

  try {
    const saved = sessionStorage.getItem(ATTR_KEY)
    if (saved) return JSON.parse(saved) as Attribution
  } catch {}

  return {
    source_platform: 'Direct',
    referrer_host: '',
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: ''
  }
}

export function trackAnalyticsEvent(payload: {
  event_type: AnalyticsEventType
  resource_id?: string
  featured_post_id?: string
  path?: string
  section?: string
  cta_label?: string
}) {
  const { visitor_id, is_returning } = getVisitorInfo()
  const attr = getAttribution()
  fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      path: payload.path || window.location.pathname,
      visitor_id,
      is_returning,
      ...attr
    })
  }).catch(() => {})
}
