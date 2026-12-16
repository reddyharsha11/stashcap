export function Loader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="stash-loader" role="status" aria-live="polite">
      <span className="stash-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
