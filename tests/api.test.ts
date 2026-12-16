import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockState = {
  role: 'admin' as 'admin' | 'editor' | 'viewer',
  isActive: true,
  validToken: true
}

function makeChain(result: unknown = { data: [], error: null, count: 0 }) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    insert: vi.fn(() => chain),
    update: vi.fn(() => chain),
    upsert: vi.fn(() => chain),
    delete: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    neq: vi.fn(() => chain),
    in: vi.fn(() => chain),
    gte: vi.fn(() => chain),
    or: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    range: vi.fn(() => Promise.resolve(result)),
    maybeSingle: vi.fn(() => Promise.resolve({ data: Array.isArray((result as { data?: unknown }).data) ? (result as { data: unknown[] }).data[0] || null : (result as { data?: unknown }).data ?? null, error: null })),
    single: vi.fn(() => Promise.resolve({ data: Array.isArray((result as { data?: unknown }).data) ? (result as { data: unknown[] }).data[0] || { id: '1' } : (result as { data?: unknown }).data ?? { id: '1' }, error: null })),
    then: (resolve: (v: unknown) => void) => Promise.resolve(result).then(resolve)
  }
  return chain
}

const mockSupabase = {
  auth: {
    getUser: vi.fn(async (token: string) => {
      if (!mockState.validToken || token === 'bad-token') {
        return { data: { user: null }, error: { message: 'Invalid token' } }
      }
      return {
        data: {
          user: {
            id: 'user-1',
            email: 'staff@stashcap.dev',
            app_metadata: { role: mockState.role }
          }
        },
        error: null
      }
    }),
    admin: {
      inviteUserByEmail: vi.fn(async (email: string) => ({
        data: { user: { id: 'user-2', email } },
        error: null
      })),
      updateUserById: vi.fn(async () => ({ data: {}, error: null }))
    }
  },
  from: vi.fn((table: string) => {
    if (table === 'profiles') {
      return makeChain({ data: [{ id: 'user-1', is_active: mockState.isActive }], error: null, count: 1 })
    }
    if (table === 'resources') {
      return makeChain({
        data: [{ id: 'res-1', type: 'guide', title: 'Test Resource', slug: 'test-resource', series_id: null }],
        error: null,
        count: 1
      })
    }
    if (table === 'series') {
      return makeChain({
        data: [{ id: 'ser-1', title: '30 Days', slug: '30-days', published: true }],
        error: null,
        count: 1
      })
    }
    return makeChain({ data: [{ id: '1', name: 'Design', slug: 'design' }], error: null, count: 1 })
  }),
  storage: {
    from: vi.fn(() => ({
      createSignedUploadUrl: vi.fn(async () => ({ data: { token: 'signed-tok' }, error: null })),
      getPublicUrl: vi.fn((p: string) => ({ data: { publicUrl: `https://cdn.example.com/${p}` } })),
      remove: vi.fn(async () => ({ error: null }))
    }))
  }
}

vi.mock('../server/config/supabase.js', () => ({
  getSupabaseAdmin: () => mockSupabase
}))

import { createApp } from '../server/app.js'

const app = createApp()

beforeEach(() => {
  mockState.role = 'admin'
  mockState.isActive = true
  mockState.validToken = true
  vi.clearAllMocks()
})

describe('Public API routes', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })

  it('GET /api/resources returns paginated items', async () => {
    const res = await request(app).get('/api/resources')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.items)).toBe(true)
    expect(res.body.total).toBe(1)
  })

  it('GET /api/resources/:slug returns item and related', async () => {
    const res = await request(app).get('/api/resources/test-resource')
    expect(res.status).toBe(200)
    expect(res.body.item.slug).toBe('test-resource')
    expect(Array.isArray(res.body.related)).toBe(true)
  })

  it('GET /api/series and /api/series/:slug return series data', async () => {
    const list = await request(app).get('/api/series?include=resources')
    expect(list.status).toBe(200)
    expect(list.body.items.length).toBe(1)

    const detail = await request(app).get('/api/series/30-days')
    expect(detail.status).toBe(200)
    expect(detail.body.series.slug).toBe('30-days')
  })

  it('GET /api/categories, /api/featured, /api/settings succeed', async () => {
    expect((await request(app).get('/api/categories')).status).toBe(200)
    expect((await request(app).get('/api/featured')).status).toBe(200)
    expect((await request(app).get('/api/settings')).status).toBe(200)
  })

  it('POST /api/events validates event_type', async () => {
    const bad = await request(app).post('/api/events').send({ event_type: 'invalid' })
    expect(bad.status).toBe(400)

    const ok = await request(app).post('/api/events').send({ event_type: 'view', path: '/explore' })
    expect(ok.status).toBe(201)
  })
})

describe('Auth & Role enforcement', () => {
  it('rejects unauthenticated requests to /api/admin/*', async () => {
    const res = await request(app).get('/api/admin/overview')
    expect(res.status).toBe(401)
  })

  it('rejects non-staff roles with 403', async () => {
    mockState.role = 'viewer'
    const res = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', 'Bearer token')
    expect(res.status).toBe(403)
  })

  it('rejects deactivated staff accounts', async () => {
    mockState.isActive = false
    const res = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', 'Bearer token')
    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('ACCOUNT_DEACTIVATED')
  })

  it('blocks editors from admin-only /users and /settings', async () => {
    mockState.role = 'editor'
    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', 'Bearer token')
    expect(usersRes.status).toBe(403)

    const settingsRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', 'Bearer token')
      .send({ creator_name: 'Test' })
    expect(settingsRes.status).toBe(403)
  })

  it('allows editors to create resources and hero settings', async () => {
    mockState.role = 'editor'
    const res = await request(app)
      .post('/api/admin/resources')
      .set('Authorization', 'Bearer token')
      .send({ type: 'guide', title: 'New Guide', summary: 'Summary', day_number: 1, published: true })
    expect(res.status).toBe(201)

    const heroRes = await request(app)
      .put('/api/admin/hero')
      .set('Authorization', 'Bearer token')
      .send({ headline: 'Updated Hero Headline' })
    expect(heroRes.status).toBe(200)
  })

  it('allows admins to manage users and settings', async () => {
    mockState.role = 'admin'
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', 'Bearer token')
    expect(res.status).toBe(200)

    const settingsRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', 'Bearer token')
      .send({ creator_name: 'LIKITH', seo_title: 'Stashcap' })
    expect(settingsRes.status).toBe(200)
  })
})

describe('Admin validation', () => {
  it('validates resource, series, category, and media sign payloads', async () => {
    const badRes = await request(app)
      .post('/api/admin/resources')
      .set('Authorization', 'Bearer token')
      .send({ title: 'A' })
    expect(badRes.status).toBe(400)

    const badSeries = await request(app)
      .post('/api/admin/series')
      .set('Authorization', 'Bearer token')
      .send({ title: 'X' })
    expect(badSeries.status).toBe(400)

    const badMedia = await request(app)
      .post('/api/admin/media/sign')
      .set('Authorization', 'Bearer token')
      .send({ filename: 'malware.exe', mime_type: 'application/x-msdownload', size_bytes: 100 })
    expect(badMedia.status).toBe(400)
  })
})
