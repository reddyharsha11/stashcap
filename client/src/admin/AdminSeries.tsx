import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminFetch, type Series } from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'
import { useUnsavedChanges } from './useUnsavedChanges'

export function AdminSeriesList({ token }: { token: string }) {
  const [items, setItems] = useState<Series[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    const params = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
    adminFetch<{ items: Series[] }>(`/series${params}`, token)
      .then((d) => { setItems(d.items); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token, q])

  const onDelete = async (s: Series) => {
    if (!window.confirm(`Delete series "${s.title}"?`)) return
    try {
      await adminFetch(`/series/${s.id}`, token, { method: 'DELETE' })
      setSuccess(`Deleted "${s.title}".`)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Series — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Series</h1>
        <Link className="key blue" to="/admin/series/new">+ New Series</Link>
      </div>

      <input
        className="input"
        style={{ maxWidth: '340px' }}
        type="search"
        placeholder="Search series…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      {loading ? (
        <Loader label="Loading series…" />
      ) : items.length === 0 ? (
        <div className="card"><p style={{ margin: 0 }}>No series yet.</p></div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Slug</th>
              <th>Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td><strong>{s.title}</strong></td>
                <td>{s.slug}</td>
                <td>{s.sort_order}</td>
                <td><span className="pill">{s.published ? 'Published' : 'Draft'}</span></td>
                <td>
                  <div className="keys">
                    <Link className="key sm" to={`/admin/series/${s.id}/edit`}>Edit</Link>
                    <button type="button" className="key sm" onClick={() => onDelete(s)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export function AdminSeriesEditor({ token }: { token: string }) {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    cover_url: '',
    sort_order: 0,
    published: true
  })

  useUnsavedChanges(dirty)

  useEffect(() => {
    if (!isEdit) return
    adminFetch<{ item: Series }>(`/series/${id}`, token)
      .then((d) => {
        setForm({
          title: d.item.title,
          slug: d.item.slug,
          description: d.item.description,
          cover_url: d.item.cover_url || '',
          sort_order: d.item.sort_order,
          published: d.item.published
        })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit, token])

  const update = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) => {
    setDirty(true)
    setForm((prev) => ({ ...prev, [key]: val }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = { ...form, cover_url: form.cover_url || null }
      if (isEdit) {
        await adminFetch(`/series/${id}`, token, { method: 'PUT', body: JSON.stringify(payload) })
        setDirty(false)
        setSuccess('Series updated.')
      } else {
        const res = await adminFetch<{ item: Series }>('/series', token, {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        setDirty(false)
        navigate(`/admin/series/${res.item.id}/edit`)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading series…" />

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title={`${isEdit ? 'Edit' : 'New'} Series — Stashcap Studio`} />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>{isEdit ? 'Edit Series' : 'New Series'}</h1>
        <div className="keys">
          <Link className="key" to="/admin/series">Back</Link>
          <button className="key blue" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Series'}
          </button>
        </div>
      </div>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <label className="field">
          Title
          <input className="input" required value={form.title} onChange={(e) => update('title', e.target.value)} />
        </label>
        <label className="field">
          Slug
          <input className="input" value={form.slug} onChange={(e) => update('slug', e.target.value)} />
        </label>
        <label className="field">
          Description
          <textarea className="textarea" value={form.description} onChange={(e) => update('description', e.target.value)} />
        </label>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 160px' }}>
          <label className="field">
            Cover URL
            <input className="input" value={form.cover_url} onChange={(e) => update('cover_url', e.target.value)} />
          </label>
          <label className="field">
            Sort Order
            <input className="input" type="number" value={form.sort_order} onChange={(e) => update('sort_order', Number(e.target.value))} />
          </label>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <input type="checkbox" checked={form.published} onChange={(e) => update('published', e.target.checked)} />
          Published
        </label>
      </div>
    </form>
  )
}
