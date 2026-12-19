import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, Play, X } from 'lucide-react'
import { trackAnalyticsEvent } from '../lib/analytics'
import type { SiteSettings } from '../lib/api'

function StashcapMark({ dark = false }: { dark?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
      <svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="56" height="54" rx="16" fill="#0B1B55" />
        <rect
          x="7"
          y="7"
          width="50"
          height="46"
          rx="13"
          fill="#1447E6"
          stroke={dark ? '#FFFFFF' : '#0B1B55'}
          strokeWidth="3"
        />
        <rect x="11" y="10" width="42" height="36" rx="10" fill="#2A5BFF" />
        <path
          d="M26 20L41 28.5L26 37V20Z"
          fill="#6CF07A"
          stroke="#0B1B55"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '1.35rem',
          color: dark ? '#FFFFFF' : '#0B1B55'
        }}
      >
        Stashcap
      </span>
    </span>
  )
}

export function PublicLayout({ settings }: { settings: SiteSettings | null }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [light, setLight] = useState({ x: 600, y: 90, active: false })
  const svgRef = useRef<SVGSVGElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  const igUrl =
    settings?.instagram_url || import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com/ft.likithh'
  const handle =
    settings?.instagram_handle || igUrl.replace(/\/+$/, '').split('/').pop() || 'ft.likithh'

  // Slowly sweep lime light across wordmark on touch devices
  useEffect(() => {
    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!isTouch || reduced) return

    let frame = 0
    let raf = 0
    const tick = () => {
      frame += 0.015
      const x = 600 + Math.sin(frame) * 460
      setLight({ x, y: 90, active: true })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onPressPlay = () => {
    setMenuOpen(false)
    if (location.pathname === '/') {
      const target = document.getElementById('fresh-resources')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    navigate('/explore')
  }

  useEffect(() => {
    trackAnalyticsEvent({ event_type: 'view', path: location.pathname })
  }, [location.pathname])

  const onWordmarkMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = ((e.clientX - rect.left) / rect.width) * 1200
    const y = ((e.clientY - rect.top) / rect.height) * 180
    setLight({ x, y, active: true })
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" to="/" aria-label="Stashcap Home">
            <StashcapMark />
          </Link>

          <div className="nav-right">
            <nav className="nav-links" aria-label="Primary">
              <NavLink to="/explore">Explore</NavLink>
              <NavLink to="/work">Work</NavLink>
              <NavLink to="/about">About</NavLink>
            </nav>

            <button type="button" className="key blue desktop-cta" onClick={onPressPlay}>
              <Play size={15} /> Press Play
            </button>

            <button
              type="button"
              className="key blue mobile-menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          <NavLink to="/explore" onClick={() => setMenuOpen(false)}>Explore</NavLink>
          <NavLink to="/work" onClick={() => setMenuOpen(false)}>Work</NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          <button type="button" className="key blue lg" onClick={onPressPlay}>
            <Play size={16} /> Press Play
          </button>
        </nav>
      )}

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-row-1">
            <div className="footer-brand-group">
              <StashcapMark dark />
              <span className="footer-handle">Resources from @{handle}</span>
              <div className="footer-socials">
                {igUrl && (
                  <a href={igUrl} target="_blank" rel="noreferrer" aria-label="Instagram">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                )}
                {settings?.youtube_url && (
                  <a href={settings.youtube_url} target="_blank" rel="noreferrer" aria-label="YouTube">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                      <path d="m10 15 5-3-5-3v6z" />
                    </svg>
                  </a>
                )}
                {settings?.twitter_url && (
                  <a href={settings.twitter_url} target="_blank" rel="noreferrer" aria-label="Twitter">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                    </svg>
                  </a>
                )}
              </div>
            </div>

            <nav className="footer-nav" aria-label="Footer navigation">
              <Link to="/explore">Explore</Link>
              <Link to="/work">Work</Link>
              <Link to="/about">About</Link>
            </nav>
          </div>

          <div className="footer-wordmark-wrap" aria-hidden="true">
            <svg
              ref={svgRef}
              className="footer-wordmark-svg"
              viewBox="0 0 1200 180"
              preserveAspectRatio="xMidYMid meet"
              onMouseMove={onWordmarkMove}
              onMouseLeave={() => setLight((l) => ({ ...l, active: false }))}
            >
              <defs>
                <radialGradient
                  id="stashcap-spot"
                  cx={light.x}
                  cy={light.y}
                  r="190"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="white" stopOpacity="1" />
                  <stop offset="65%" stopColor="white" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="white" stopOpacity="0" />
                </radialGradient>
                <mask id="stashcap-mask">
                  <rect width="1200" height="180" fill="url(#stashcap-spot)" />
                </mask>
              </defs>

              <text x="50%" y="148" textAnchor="middle" className="footer-wordmark-outline">
                STASHCAP
              </text>
              <text
                x="50%"
                y="148"
                textAnchor="middle"
                className="footer-wordmark-lime"
                mask="url(#stashcap-mask)"
                style={{ opacity: light.active ? 1 : 0 }}
              >
                STASHCAP
              </text>
            </svg>
          </div>

          <div className="footer-row-3">
            <span>© 2026 Stashcap</span>
          </div>
        </div>
      </footer>
    </>
  )
}
