import { Link } from 'react-router-dom'
import { Briefcase, Building2, ExternalLink } from 'lucide-react'
import type { SiteSettings } from '../lib/api'
import { SeoHead } from '../components/SeoHead'

export function WorkPage({ settings }: { settings: SiteSettings | null }) {
  const igUrl =
    settings?.instagram_url || import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com/likith.creates'

  return (
    <div className="section container">
      <SeoHead
        title="Work — Jobs & Internships | Stashcap"
        description="Curated creative and tech jobs, internships, and direct hiring opportunities."
      />

      <div className="section-head">
        <div>
          <span className="pill lime" style={{ marginBottom: '0.5rem' }}>Jobs &amp; Internships</span>
          <h1>Work</h1>
          <p style={{ color: 'var(--muted)', margin: '0.4rem 0 0', maxWidth: '620px' }}>
            Curated jobs and internships for creators, designers, and developers—plus a direct path for companies looking to hire.
          </p>
        </div>

        <a className="key blue lg" href={igUrl} target="_blank" rel="noreferrer">
          <Building2 size={17} /> Hire Directly <ExternalLink size={15} />
        </a>
      </div>

      <div className="grid-2">
        <section className="card" style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="keys">
            <span className="pill blue"><Briefcase size={13} /> Open Roles</span>
          </div>
          <h2>Curated Job &amp; Internship Feed</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Live scraped roles and internships will appear here automatically so you can filter and apply in one click.
          </p>
          <div className="stash-loader" style={{ width: 'fit-content' }}>
            <span className="stash-spinner" aria-hidden="true" />
            <span>Job feed integration coming soon</span>
          </div>
        </section>

        <section className="card" style={{ display: 'grid', gap: '0.85rem', background: 'var(--white)' }}>
          <div className="keys">
            <span className="pill lime"><Building2 size={13} /> For Companies</span>
          </div>
          <h2>Looking to hire talent?</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Companies can reach out directly to post roles or connect with creators and builders from the community.
          </p>
          <div className="keys" style={{ marginTop: 'auto' }}>
            <a className="key lime" href={igUrl} target="_blank" rel="noreferrer">
              Hire Directly <ExternalLink size={15} />
            </a>
            <Link className="key" to="/explore">Browse Resources</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
