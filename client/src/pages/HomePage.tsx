import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Play } from 'lucide-react'
import {
  apiGet,
  type HeroSettings,
  type Resource,
  type Series,
  type SiteSettings
} from '../lib/api'
import { localMedia } from '../lib/assets'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

function renderHighlightedHeadline(headline: string, word: string) {
  if (!word.trim()) return headline
  const idx = headline.toLowerCase().indexOf(word.trim().toLowerCase())
  if (idx === -1) return headline
  const before = headline.slice(0, idx)
  const match = headline.slice(idx, idx + word.trim().length)
  const after = headline.slice(idx + word.trim().length)
  return (
    <>
      {before}
      <span className="hero-highlight">{match}</span>
      {after}
    </>
  )
}

export function HomePage({
  settings,
  hero
}: {
  settings: SiteSettings | null
  hero: HeroSettings | null
}) {
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [selectedDays, setSelectedDays] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [videoReady, setVideoReady] = useState(false)

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const saveData =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)

  const shouldPlayVideo = !prefersReducedMotion && !saveData

  const loadHome = () => {
    setLoading(true)
    setError('')
    apiGet<{ items: Series[] }>('/series?include=resources')
      .then((res) => {
        const list = res.items || []
        setSeriesList(list)
        const initialDays: Record<string, number> = {}
        for (const s of list) {
          const days = Array.from(
            new Set(
              (s.resources || [])
                .map((r) => r.day_number)
                .filter((d): d is number => typeof d === 'number' && d >= 1)
            )
          ).sort((a, b) => a - b)
          if (days.length > 0) initialDays[s.id] = days[0]
        }
        setSelectedDays(initialDays)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(loadHome, [])

  const desktopMp4 = hero?.desktop_video_url || localMedia.heroDesktopMp4 || '/HERO-VDO-PC.mp4'
  const desktopWebm = localMedia.heroDesktopWebm
  const mobileMp4 = hero?.mobile_video_url || localMedia.heroMobileMp4 || '/HERO-VDO-MOB.mp4'
  const mobileWebm = localMedia.heroMobileWebm
  const posterUrl = hero?.poster_url || localMedia.heroPoster
  const hasVideo = Boolean(desktopMp4 || desktopWebm || mobileMp4 || mobileWebm)

  const headline = hero?.headline || 'A keyboard full of useful things.'
  const highlightWord = hero?.highlight_word || 'useful'
  const heroDesc =
    hero?.description ||
    'Techniques, tools, and downloadable kits shared on Instagram—organised by series and by day so you can actually find and use them.'

  const igUrl =
    settings?.instagram_url || import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com/likith.creates'
  const handle =
    settings?.instagram_handle || igUrl.replace(/\/+$/, '').split('/').pop() || 'likith.creates'
  const aboutTags = settings?.about_tags?.length
    ? settings.about_tags.slice(0, 3)
    : ['Series-organised', 'Creator-tested', 'Ready to use']

  return (
    <>
      <SeoHead
        title={settings?.seo_title || 'Stashcap — Techniques, Tools & Creator Resources'}
        description={settings?.seo_description}
        image={settings?.og_image_url}
      />

      {/* HERO (Full viewport minus 64px navbar) */}
      <section className="hero">
        <picture>
          <source srcSet="/hero-mob-img.png" media="(max-width: 767px)" />
          <img
            className="hero-media"
            src="/hero-pc-img.png"
            alt="Stashcap hero backdrop"
          />
        </picture>

        <div className="container">
          <div className="hero-content">
            <div className="hero-text">
              <h1 className="hero-headline">{renderHighlightedHeadline(headline, highlightWord)}</h1>
              <p className="hero-desc">Tutorials, tools and resources, all in one place.</p>
            </div>
            <div className="keys">
              <Link className="key lime lg" to={hero?.primary_cta_href || '/explore'}>
                <Play size={16} /> {hero?.primary_cta_label || 'Explore Resources'}
              </Link>
              <Link className="key white lg" to={hero?.secondary_cta_href || '/about'}>
                {hero?.secondary_cta_label || 'About the Creator'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* RESOURCES SECTION (Grouped by Series & Day) */}
      <section id="fresh-resources" className="fresh-section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Fresh from Instagram</h2>
              <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>
                Techniques, tools, and kits from @{handle}, organised by series and by day.
              </p>
            </div>
            <Link className="key blue" to="/explore">
              See everything <ArrowRight size={16} />
            </Link>
          </div>

          {error ? (
            <div className="error-banner" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <span><strong>Could not load series:</strong> {error}</span>
              <button type="button" className="key sm" onClick={loadHome}>Try again</button>
            </div>
          ) : loading ? (
            <Loader label="Loading series…" />
          ) : seriesList.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0 }}>No series published yet. Check back soon!</p>
            </div>
          ) : (
            <div className="series-strip">
              {seriesList.map((series) => {
                const allItems: Resource[] = series.resources || []
                const days = Array.from(
                  new Set(
                    allItems
                      .map((r) => r.day_number)
                      .filter((d): d is number => typeof d === 'number' && d >= 1)
                  )
                ).sort((a, b) => a - b)

                const activeDay = selectedDays[series.id]
                const visibleItems =
                  activeDay !== undefined
                    ? allItems.filter((r) => r.day_number === activeDay)
                    : allItems

                return (
                  <article key={series.id} className="series-row">
                    <div className="series-row-head">
                      <div>
                        <span className="pill blue" style={{ marginBottom: '0.45rem' }}>Series</span>
                        <h3>{series.title}</h3>
                        {series.description && (
                          <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.95rem' }}>
                            {series.description}
                          </p>
                        )}
                      </div>
                      <Link className="key sm" to={`/explore?series=${series.slug}`}>
                        View series
                      </Link>
                    </div>

                    {days.length > 0 && (
                      <div className="day-chips" role="group" aria-label={`Days in ${series.title}`}>
                        {days.map((day) => (
                          <button
                            key={day}
                            type="button"
                            className="key sm"
                            aria-pressed={activeDay === day}
                            onClick={() =>
                              setSelectedDays((prev) => ({ ...prev, [series.id]: day }))
                            }
                          >
                            Day {day}
                          </button>
                        ))}
                      </div>
                    )}

                    {visibleItems.length === 0 ? (
                      <p style={{ margin: 0, color: 'var(--muted)' }}>No items for this day yet.</p>
                    ) : (
                      <div className="resource-strip-list">
                        {visibleItems.map((item) => (
                          <div key={item.id} className="resource-strip-item">
                            <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                              <div className="keys" style={{ marginBottom: '0.3rem', gap: '0.4rem' }}>
                                <span className="pill lime">{item.type}</span>
                                <span className="pill">
                                  {series.title}
                                  {item.day_number ? ` · Day ${item.day_number}` : ''}
                                </span>
                              </div>
                              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>
                                {item.title}
                              </strong>
                              {item.summary && (
                                <p style={{ margin: '0.15rem 0 0', color: 'var(--muted)', fontSize: '0.92rem' }}>
                                  {item.summary}
                                </p>
                              )}
                            </div>
                            <Link className="key blue sm" to={`/explore/${item.slug}`}>
                              Open <ArrowRight size={14} />
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* COMPACT ABOUT SECTION (~440px) */}
      <section className="about-band">
        {[
          { cls: 'star-dec s1', size: 34 },
          { cls: 'star-dec s2', size: 22 },
          { cls: 'star-dec s3', size: 30 },
          { cls: 'star-dec s4', size: 24 }
        ].map((st, idx) => (
          <svg
            key={idx}
            className={st.cls}
            width={st.size}
            height={st.size}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M12 1 Q14 10 23 12 Q14 14 12 23 Q10 14 1 12 Q10 10 12 1Z"
              fill="#6CF07A"
              stroke="#0B1B55"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        ))}

        <div className="container">
          <div className="about-split">
            <div className="arch-frame">
              <img
                src={localMedia.creatorPortrait || '/creator-img.png'}
                alt={`Portrait of ${settings?.creator_name || 'the creator'}`}
                loading="lazy"
              />
            </div>

            <div>
              <h2>
                {settings?.about_title || 'Built for creators who want to keep the good stuff.'}
              </h2>
              <p style={{ color: 'var(--muted)', fontSize: '1.05rem', margin: '0.85rem 0 1.25rem' }}>
                {settings?.about_body ||
                  `Stashcap collects the techniques, tools and resources shared on @${handle} and organises them by series and by day.`}
              </p>

              <div className="keys" style={{ marginBottom: '1.25rem' }}>
                {aboutTags.map((tag) => (
                  <span key={tag} className="pill lime">{tag}</span>
                ))}
              </div>

              <div className="keys">
                <Link className="key blue" to="/explore">Explore Resources</Link>
                <Link className="key" to="/about">Read More</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
