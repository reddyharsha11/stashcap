import { Link } from 'react-router-dom'
import { SeoHead } from '../components/SeoHead'

export function NotFoundPage() {
  return (
    <div className="section container">
      <SeoHead title="404 — Key Not Found | Stashcap" />
      <div className="card" style={{ padding: '2.5rem', textAlign: 'center', maxWidth: '560px', marginInline: 'auto' }}>
        <span className="pill lime" style={{ marginBottom: '0.75rem' }}>404</span>
        <h1>Key not found</h1>
        <p style={{ color: 'var(--muted)' }}>
          The page you’re looking for doesn’t exist or was moved.
        </p>
        <div className="keys" style={{ justifyContent: 'center', marginTop: '1.25rem' }}>
          <Link className="key blue" to="/">Back to home</Link>
          <Link className="key" to="/explore">Explore resources</Link>
        </div>
      </div>
    </div>
  )
}
