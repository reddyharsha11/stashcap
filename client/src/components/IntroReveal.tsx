import { useEffect, useState } from 'react'

export function IntroReveal() {
  const [phase, setPhase] = useState<'active' | 'exiting' | 'done'>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'done'
    }
    return 'active'
  })

  useEffect(() => {
    if (phase === 'done') return

    const exitTimer = window.setTimeout(() => setPhase('exiting'), 1450)
    const doneTimer = window.setTimeout(() => setPhase('done'), 1880)

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
    }
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      className={`intro-reveal${phase === 'exiting' ? ' is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="intro-ambient" />

      <div className="intro-stage">
        <span className="intro-glow-point" />
        <span className="intro-ripple r1" />
        <span className="intro-ripple r2" />

        <span className="intro-particle p1" />
        <span className="intro-particle p2" />
        <span className="intro-particle p3" />
        <span className="intro-particle p4" />

        <div className="intro-logo-wrap">
          <img
            src="/stashcap-logo.png?v=2"
            alt="Stashcap"
            className="intro-logo"
            width={168}
            height={168}
          />
        </div>
      </div>
    </div>
  )
}
