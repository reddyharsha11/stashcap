import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, ExternalLink } from 'lucide-react'
import { apiGet, sanitize, trackEvent, type Resource } from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

export function ExploreDetailPage() {
  const { slug } = useParams()
  const [item, setItem] = useState<Resource | null>(null)
  const [related, setRelated] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    apiGet<{ item: Resource; related: Resource[] }>(`/resources/${slug}`)
      .then((d) => {
        setItem(d.item)
        setRelated(d.related)
        setError('')
        trackEvent({ event_type: 'view', resource_id: d.item.id })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [slug])

  if (loading) {
    return (
      <div className="section container">
        <Loader label="Loading resource…" />
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="section container">
        <div className="card" role="alert">
          <h2>Resource not found</h2>
          <p>{error || 'This resource may have been moved or unpublished.'}</p>
          <Link className="key" to="/explore"><ArrowLeft size={16} /> Back to Explore</Link>
        </div>
      </div>
    )
  }

  return (
    <article className="section container">
      <SeoHead
        title={`${item.title} — Stashcap`}
        description={item.summary}
        image={item.cover_url || undefined}
      />
      <div style={{ marginBottom: '1.25rem' }}>
        <Link className="key sm" to="/explore"><ArrowLeft size={15} /> Back to Explore</Link>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <div className="keys" style={{ marginBottom: '0.85rem', gap: '0.45rem' }}>
          <span className="pill lime">{item.type}</span>
          {item.series && (
            <span className="pill blue">
              {item.series.title}
              {item.day_number ? ` · Day ${item.day_number}` : ''}
            </span>
          )}
          {item.category && <span className="pill">{item.category.name}</span>}
        </div>

        <h1>{item.title}</h1>
        {item.summary && (
          <p style={{ fontSize: '1.08rem', color: 'var(--muted)', marginTop: '0.6rem' }}>{item.summary}</p>
        )}

        {item.cover_url && (
          <img
            src={item.cover_url}
            alt={item.title}
            loading="lazy"
            style={{
              width: '100%',
              maxHeight: '420px',
              objectFit: 'cover',
              borderRadius: '12px',
              border: '2px solid var(--navy)',
              margin: '1.25rem 0'
            }}
          />
        )}

        {item.body && (
          <div
            style={{ marginTop: '1rem' }}
            dangerouslySetInnerHTML={{ __html: sanitize(item.body) }}
          />
        )}

        {Array.isArray(item.steps) && item.steps.length > 0 && (
          <section style={{ marginTop: '1.75rem' }}>
            <h2>Step-by-step</h2>
            <ol style={{ display: 'grid', gap: '0.85rem', paddingLeft: '1.25rem', marginTop: '0.85rem' }}>
              {item.steps.map((step, idx) => (
                <li key={idx} className="card" style={{ padding: '1rem 1.2rem' }}>
                  <strong>{step.title}</strong>
                  {step.detail && <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)' }}>{step.detail}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {(item.download_url || item.external_url) && (
          <div className="keys" style={{ marginTop: '1.75rem' }}>
            {item.download_url && (
              <a
                className="key lime"
                href={item.download_url}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent({ event_type: 'download', resource_id: item.id })}
              >
                <Download size={16} /> Download file
              </a>
            )}
            {item.external_url && (
              <a
                className="key blue"
                href={item.external_url}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent({ event_type: 'outbound_click', resource_id: item.id })}
              >
                <ExternalLink size={16} /> Open link
              </a>
            )}
          </div>
        )}
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: '3rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>Related resources</h2>
          <div className="grid-3">
            {related.map((r) => (
              <article key={r.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div className="keys" style={{ gap: '0.4rem' }}>
                  <span className="pill lime">{r.type}</span>
                  {r.day_number && <span className="pill">Day {r.day_number}</span>}
                </div>
                <h3>{r.title}</h3>
                <p style={{ margin: 0, color: 'var(--muted)', flexGrow: 1 }}>{r.summary}</p>
                <div>
                  <Link className="key sm" to={`/explore/${r.slug}`}>Open</Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
