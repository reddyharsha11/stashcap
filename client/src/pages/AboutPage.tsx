import { ExternalLink } from 'lucide-react'
import type { SiteSettings } from '../lib/api'
import { localMedia } from '../lib/assets'
import { SeoHead } from '../components/SeoHead'

export function AboutPage({ settings }: { settings: SiteSettings | null }) {
  const name = settings?.creator_name || 'LIKITH'
  const igUrl =
    settings?.instagram_url || import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com/likith.creates'
  const handle =
    settings?.instagram_handle || igUrl.replace(/\/+$/, '').split('/').pop() || 'likith.creates'
  const tags = settings?.about_tags?.length
    ? settings.about_tags
    : ['Series-organised', 'Creator-tested', 'Ready to use']

  return (
    <div className="section container">
      <SeoHead
        title={`About ${name} — Stashcap`}
        description={settings?.about_body}
      />

      <div className="card" style={{ padding: '2rem' }}>
        <div className="about-split">
          <div className="arch-frame">
            <img src={localMedia.creatorPortrait || '/creator-img.png'} alt={`Portrait of ${name}`} />
          </div>

          <div>
            <span className="pill lime" style={{ marginBottom: '0.65rem' }}>@{handle}</span>
            <h1>{settings?.about_title || `Hi, I'm ${name}`}</h1>
            <p style={{ color: 'var(--muted)', fontSize: '1.06rem', margin: '0.9rem 0 1.25rem' }}>
              {settings?.about_body ||
                `Stashcap collects the techniques, tools and resources shared on @${handle} and organises them by series and by day.`}
            </p>

            <div className="keys" style={{ marginBottom: '1.35rem' }}>
              {tags.map((t) => (
                <span key={t} className="pill">{t}</span>
              ))}
            </div>

            <div className="keys">
              <a className="key blue" href={igUrl} target="_blank" rel="noreferrer">
                Instagram <ExternalLink size={15} />
              </a>
              {settings?.youtube_url && (
                <a className="key" href={settings.youtube_url} target="_blank" rel="noreferrer">
                  YouTube <ExternalLink size={15} />
                </a>
              )}
              {settings?.twitter_url && (
                <a className="key" href={settings.twitter_url} target="_blank" rel="noreferrer">
                  X / Twitter <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
