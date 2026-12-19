export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      className="stash-spinner"
      style={{ width: size, height: size, borderWidth: size <= 16 ? 2 : 3 }}
      aria-hidden="true"
    />
  )
}

export function Loader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="stash-loader" role="status" aria-live="polite">
      <Spinner size={20} />
      <span>{label}</span>
    </div>
  )
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid-3" role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card skeleton-card" aria-hidden="true">
          <div className="skeleton-line" style={{ width: '42%', height: '22px', borderRadius: '999px' }} />
          <div className="skeleton-line" style={{ width: '85%', height: '26px' }} />
          <div className="skeleton-line" style={{ width: '100%', height: '16px' }} />
          <div className="skeleton-line" style={{ width: '68%', height: '16px' }} />
          <div className="skeleton-line" style={{ width: '36%', height: '38px', borderRadius: '12px', marginTop: '0.5rem' }} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="card" role="status" aria-label="Loading table" style={{ display: 'grid', gap: '0.85rem' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', alignItems: 'center' }}
        >
          <div className="skeleton-line" style={{ width: '75%', height: '18px' }} />
          <div className="skeleton-line" style={{ width: '60%', height: '18px' }} />
          <div className="skeleton-line" style={{ width: '50%', height: '28px', borderRadius: '10px' }} />
        </div>
      ))}
    </div>
  )
}
