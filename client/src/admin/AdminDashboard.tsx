import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminFetch } from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

interface OverviewData {
  totals: { resources: number; series: number; drafts: number; featured: number }
  recentEdits: { id: string; title: string; type: string; published: boolean; updated_at: string }[]
  topViews: { id: string; title: string; type: string; views_count: number }[]
  topDownloads: { id: string; title: string; type: string; downloads_count: number }[]
}

export function AdminDashboard({ token }: { token: string }) {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    adminFetch<OverviewData>('/overview', token)
      .then((d) => { setData(d); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <SeoHead title="Overview — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Studio Overview</h1>
        <div className="keys">
          <Link className="key blue" to="/admin/resources/new">+ New Resource</Link>
          <Link className="key" to="/admin/series/new">+ New Series</Link>
        </div>
      </div>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {loading ? (
        <Loader label="Loading overview…" />
      ) : data && (
        <>
          <div className="grid-3">
            <div className="card"><strong>Resources</strong><h2>{data.totals.resources}</h2></div>
            <div className="card"><strong>Series</strong><h2>{data.totals.series}</h2></div>
            <div className="card"><strong>Drafts</strong><h2>{data.totals.drafts}</h2></div>
            <div className="card"><strong>Featured Posts</strong><h2>{data.totals.featured}</h2></div>
          </div>

          <div className="grid-2">
            <section className="card">
              <h3 style={{ marginBottom: '0.75rem' }}>Recent Edits</h3>
              {data.recentEdits.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>No resources yet.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.45rem' }}>
                  {data.recentEdits.map((r) => (
                    <li key={r.id}>
                      <Link to={`/admin/resources/${r.id}/edit`}>{r.title}</Link>{' '}
                      <span className="pill">{r.published ? 'published' : 'draft'}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <h3 style={{ marginBottom: '0.75rem' }}>Top Viewed Resources</h3>
              {data.topViews.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>No views yet.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.45rem' }}>
                  {data.topViews.map((r) => (
                    <li key={r.id}>
                      {r.title} — <strong>{r.views_count}</strong> views
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
