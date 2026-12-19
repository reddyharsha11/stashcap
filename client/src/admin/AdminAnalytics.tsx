import { useEffect, useState } from 'react'
import { adminFetch } from '../lib/api'
import { SkeletonTable } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

interface EnterpriseAnalytics {
  days: number
  summary: {
    totalEvents: number
    uniqueVisitors: number
    returningVisitors: number
    newVisitors: number
    views: number
    previews: number
    downloads: number
    ctaClicks: number
    conversionRate: number
  }
  bySource: Array<{ platform: string; count: number }>
  byCampaign: Array<{ campaign: string; source: string; medium: string; count: number }>
  byPage: Array<{ path: string; count: number }>
  bySection: Array<{ label: string; count: number }>
  byResource: Array<{ id: string; title: string; type: string; views_count: number; downloads_count: number }>
  dailySeries: Array<{ date: string; views: number; downloads: number; clicks: number }>
}

export function AdminAnalytics({ token }: { token: string }) {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<EnterpriseAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    adminFetch<EnterpriseAnalytics>(`/analytics?days=${days}`, token)
      .then((d) => { setData(d); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token, days])

  const dailySeries = data?.dailySeries ?? []
  const bySource = data?.bySource ?? []
  const byCampaign = data?.byCampaign ?? []
  const byPage = data?.byPage ?? []
  const bySection = data?.bySection ?? []
  const byResource = data?.byResource ?? []
  const maxDaily = Math.max(1, ...(dailySeries.length ? dailySeries.map((d) => d.views + d.downloads + d.clicks) : [1]))

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <SeoHead title="Analytics — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Enterprise Analytics</h1>
          <p style={{ margin: 0, color: 'var(--muted)' }}>Traffic sources, UTM campaigns, engagement, and conversions.</p>
        </div>
        <div className="keys">
          {[7, 30, 90].map((d) => (
            <button key={d} type="button" className="key sm" aria-pressed={days === d} onClick={() => setDays(d)}>
              Last {d}d
            </button>
          ))}
        </div>
      </div>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {loading ? (
        <SkeletonTable rows={6} />
      ) : data && (
        <>
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
            <div className="card"><span>Unique Visitors</span><h2>{data.summary?.uniqueVisitors ?? 0}</h2></div>
            <div className="card"><span>New / Returning</span><h2>{data.summary?.newVisitors ?? 0} / {data.summary?.returningVisitors ?? 0}</h2></div>
            <div className="card"><span>Views &amp; Previews</span><h2>{(data.summary?.views ?? 0) + (data.summary?.previews ?? 0)}</h2></div>
            <div className="card"><span>Downloads</span><h2>{data.summary?.downloads ?? 0}</h2></div>
            <div className="card"><span>CTA Clicks</span><h2>{data.summary?.ctaClicks ?? 0}</h2></div>
            <div className="card"><span>Conversion Rate</span><h2>{data.summary?.conversionRate ?? 0}%</h2></div>
          </div>

          <section className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Daily Activity</h3>
            {dailySeries.length === 0 ? (
              <p style={{ color: 'var(--muted)', margin: 0 }}>No events recorded in this range yet.</p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '140px', overflowX: 'auto', paddingTop: '1rem' }}>
                {dailySeries.map((d) => {
                  const total = d.views + d.downloads + d.clicks
                  const pct = Math.max(8, Math.round((total / maxDaily) * 100))
                  return (
                    <div key={d.date} title={`${d.date}: ${total} events`} style={{ flex: '1 0 18px', display: 'grid', justifyItems: 'center', gap: '4px' }}>
                      <div style={{ width: '100%', maxWidth: '28px', height: `${pct}%`, background: 'var(--blue)', borderRadius: '6px 6px 0 0' }} />
                      <span style={{ fontSize: '10px', color: 'var(--muted)' }}>{d.date.slice(5)}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <div className="grid-2">
            <section className="card">
              <h3>Traffic Sources</h3>
              {bySource.length === 0 ? <p style={{ color: 'var(--muted)' }}>No data yet.</p> : (
                <table className="admin-table">
                  <thead><tr><th>Platform</th><th>Events</th></tr></thead>
                  <tbody>
                    {bySource.map((s) => <tr key={s.platform}><td>{s.platform}</td><td><strong>{s.count}</strong></td></tr>)}
                  </tbody>
                </table>
              )}
            </section>

            <section className="card">
              <h3>UTM Campaigns</h3>
              {byCampaign.length === 0 ? <p style={{ color: 'var(--muted)' }}>No UTM-tagged visits yet.</p> : (
                <table className="admin-table">
                  <thead><tr><th>Campaign</th><th>Source / Medium</th><th>Events</th></tr></thead>
                  <tbody>
                    {byCampaign.map((c, i) => (
                      <tr key={i}><td>{c.campaign}</td><td>{c.source} / {c.medium}</td><td><strong>{c.count}</strong></td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <div className="grid-2">
            <section className="card">
              <h3>Top Pages</h3>
              {byPage.length === 0 ? <p style={{ color: 'var(--muted)' }}>No page views yet.</p> : (
                <table className="admin-table">
                  <thead><tr><th>Path</th><th>Views</th></tr></thead>
                  <tbody>
                    {byPage.map((p) => <tr key={p.path}><td>{p.path}</td><td><strong>{p.count}</strong></td></tr>)}
                  </tbody>
                </table>
              )}
            </section>

            <section className="card">
              <h3>Section &amp; CTA Engagement</h3>
              {bySection.length === 0 ? <p style={{ color: 'var(--muted)' }}>No section/CTA events yet.</p> : (
                <table className="admin-table">
                  <thead><tr><th>Section / CTA</th><th>Clicks</th></tr></thead>
                  <tbody>
                    {bySection.map((s) => <tr key={s.label}><td>{s.label}</td><td><strong>{s.count}</strong></td></tr>)}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="card">
            <h3>Resource Performance</h3>
            {byResource.length === 0 ? <p style={{ color: 'var(--muted)' }}>No resources yet.</p> : (
              <table className="admin-table">
                <thead><tr><th>Resource</th><th>Type</th><th>Views</th><th>Downloads</th></tr></thead>
                <tbody>
                  {byResource.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.title}</strong></td>
                      <td><span className="pill lime">{r.type}</span></td>
                      <td>{r.views_count}</td>
                      <td>{r.downloads_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  )
}
