import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { SeoHead } from '../components/SeoHead'
import type { SiteSettings } from '../lib/api'

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

export function AboutPage({ settings }: { settings: SiteSettings | null }) {
  const igUrl = settings?.about_likith_instagram_url || settings?.instagram_url || 'https://instagram.com/ft.likithh'
  const harshaLinkedin = settings?.about_harsha_linkedin_url || 'https://www.linkedin.com/in/harshavardhanreddy-/'
  const likithLinkedin = 'https://www.linkedin.com/in/likith-mamidi/'
  const supportEmail = 'workslikith@gmail.com'

  return (
    <div className="section container" style={{ display: 'grid', gap: '2.5rem', maxWidth: '860px' }}>
      <SeoHead
        title="About | Stashcap"
        description="Two friends, one shared stash. Useful discoveries deserve a place where people can find them, revisit them and put them into action."
        canonicalPath="/about"
      />

      {/* 1. Hero */}
      <section>
        <span className="hero-kicker">About Stashcap</span>
        <h1 className="section-title">
          Two friends, one <span className="hero-highlight">shared</span> stash.
        </h1>
        <p style={{ fontSize: '1.12rem', color: 'var(--ink)', margin: 0 }}>
          We’ve always loved <strong>discovering new things</strong>, exploring technology and sharing what we learn.
          Stashcap grew from a simple thought: <strong>useful discoveries</strong> deserve a place where people can
          find them, revisit them and <strong>put them into action</strong>.
        </p>
      </section>

      {/* 2. Our story */}
      <section className="card" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2>It started with a simple habit.</h2>
        <p style={{ margin: 0 }}>
          We’ve always enjoyed exploring new technologies, discovering useful tools and{' '}
          <strong>sharing interesting things</strong> with friends.
        </p>
        <p style={{ margin: 0 }}>
          But good conversations don’t always last. Interesting ideas get forgotten, useful explanations get lost, and
          things worth revisiting aren’t always easy to find.
        </p>
        <p style={{ margin: 0 }}>
          We wanted to create a place where those discoveries could{' '}
          <span className="hero-highlight" style={{ padding: '0.02em 0.3em' }}>live beyond a conversation</span>.
        </p>
        <p style={{ margin: 0, fontWeight: 700, color: 'var(--ink)' }}>
          That’s how Stashcap came to life.
        </p>
      </section>

      {/* 3. A shared idea */}
      <section className="card" style={{ display: 'grid', gap: '0.75rem' }}>
        <h2>Different perspectives. One shared space.</h2>
        <p style={{ margin: 0 }}>
          Stashcap is built around a simple belief: discovering something useful is great, but being able to{' '}
          <strong>find it again and share it with others</strong> makes it even better.
        </p>
      </section>

      {/* 4. Closing */}
      <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0 }}>Find something worth saving.</h2>
          <p style={{ margin: '0.35rem 0 0' }}>
            Explore what’s here, discover something new and keep the things worth coming back to.
          </p>
        </div>
        <div className="keys">
          <Link className="key blue" to="/explore">Explore resources</Link>
          <a
            className="key lime"
            href={igUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow on Instagram"
          >
            <InstagramIcon /> Follow on Instagram
          </a>
        </div>
      </section>

      {/* 5. Minimal Contact & Social Links */}
      <section style={{ display: 'grid', gap: '0.85rem' }}>
        <h3 style={{ margin: 0 }}>Connect</h3>
        <div className="card" style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', paddingBottom: '0.75rem', borderBottom: '1px solid var(--divider)' }}>
            <strong>Likith</strong>
            <div className="keys">
              <a className="key sm" href={igUrl} target="_blank" rel="noopener noreferrer" aria-label="Likith on Instagram">
                <InstagramIcon /> Instagram
              </a>
              <a className="key sm" href={likithLinkedin} target="_blank" rel="noopener noreferrer" aria-label="Likith on LinkedIn">
                <LinkedInIcon /> LinkedIn
              </a>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', paddingBottom: '0.75rem', borderBottom: '1px solid var(--divider)' }}>
            <strong>Harshavardhan</strong>
            <div className="keys">
              <a className="key sm" href="https://www.instagram.com/reddyb_harshavardhan_11" target="_blank" rel="noopener noreferrer" aria-label="Harshavardhan on Instagram">
                <InstagramIcon /> Instagram
              </a>
              <a className="key sm" href={harshaLinkedin} target="_blank" rel="noopener noreferrer" aria-label="Harshavardhan on LinkedIn">
                <LinkedInIcon /> LinkedIn
              </a>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', paddingBottom: '0.75rem', borderBottom: '1px solid var(--divider)' }}>
            <strong>Stashcap</strong>
            <div className="keys">
              <a className="key sm" href={igUrl} target="_blank" rel="noopener noreferrer" aria-label="Stashcap on Instagram">
                <InstagramIcon /> Instagram
              </a>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <strong>Support</strong>
            <div className="keys">
              <a className="key sm" href={`mailto:${supportEmail}`} aria-label="Email Stashcap support">
                <Mail size={15} /> Email Support
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
