import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { SeoHead } from '../components/SeoHead'

export function WorkDetailPage() {
  const { slug } = useParams()

  return (
    <div className="section container">
      <SeoHead title="Role Details — Stashcap" />
      <div style={{ marginBottom: '1.25rem' }}>
        <Link className="key sm" to="/work"><ArrowLeft size={15} /> Back to Work</Link>
      </div>
      <div className="card" style={{ padding: '2rem' }}>
        <span className="pill lime" style={{ marginBottom: '0.6rem' }}>Role Preview</span>
        <h1>{slug ? slug.replace(/-/g, ' ') : 'Job Listing'}</h1>
        <p style={{ color: 'var(--muted)' }}>
          Individual job and internship detail pages will populate automatically once the live job feed is connected.
        </p>
        <Link className="key blue" to="/work">View Work Board</Link>
      </div>
    </div>
  )
}
