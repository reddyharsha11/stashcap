import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminFetch, supabase, type Category, type Resource, type ResourceStep, type Series } from '../lib/api'
import { Loader, SkeletonTable } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'
import { useUnsavedChanges } from './useUnsavedChanges'

export function AdminResourcesList({ token }: { token: string }) {
  const [items, setItems] = useState<Resource[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [published, setPublished] = useState('all')
  const [sort, setSort] = useState('updated_at')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams({ sort })
    if (type !== 'all') params.set('type', type)
    if (published !== 'all') params.set('published', published)
    if (q.trim()) params.set('q', q.trim())

    adminFetch<{ items: Resource[] }>(`/resources?${params.toString()}`, token)
      .then((d) => {
        setItems(d.items)
        setSelected([])
        setError('')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token, type, published, sort, q])

  const onBulk = async (action: 'publish' | 'unpublish' | 'delete') => {
    if (selected.length === 0) return
    if (action === 'delete' && !window.confirm(`Delete ${selected.length} selected resource(s)?`)) return
    try {
      await adminFetch('/resources/bulk', token, {
        method: 'POST',
        body: JSON.stringify({ ids: selected, action })
      })
      setSuccess(`Bulk action "${action}" completed.`)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const onDelete = async (item: Resource) => {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return
    try {
      await adminFetch(`/resources/${item.id}`, token, { method: 'DELETE' })
      setSuccess(`Deleted "${item.title}".`)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Resources — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Resources</h1>
        <Link className="key blue" to="/admin/resources/new">+ New Resource</Link>
      </div>

      <div className="card" style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <input
          className="input"
          type="search"
          placeholder="Search resources…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>
          <option value="guide">Guide</option>
          <option value="tool">Tool</option>
          <option value="download">Download</option>
        </select>
        <select className="select" value={published} onChange={(e) => setPublished(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="true">Published</option>
          <option value="false">Drafts</option>
        </select>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="updated_at">Recently updated</option>
          <option value="title">Title</option>
          <option value="day_number">Day number</option>
          <option value="views_count">Most viewed</option>
        </select>
      </div>

      {selected.length > 0 && (
        <div className="card keys">
          <span><strong>{selected.length}</strong> selected:</span>
          <button type="button" className="key sm lime" onClick={() => onBulk('publish')}>Publish</button>
          <button type="button" className="key sm" onClick={() => onBulk('unpublish')}>Unpublish</button>
          <button type="button" className="key sm" onClick={() => onBulk('delete')}>Delete</button>
        </div>
      )}

      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      {loading ? (
        <SkeletonTable rows={6} />
      ) : items.length === 0 ? (
        <div className="card"><p style={{ margin: 0 }}>No resources found.</p></div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={selected.length === items.length && items.length > 0}
                  onChange={(e) => setSelected(e.target.checked ? items.map((i) => i.id) : [])}
                />
              </th>
              <th>Title</th>
              <th>Type</th>
              <th>Series / Day</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title}`}
                    checked={selected.includes(item.id)}
                    onChange={(e) =>
                      setSelected((prev) =>
                        e.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)
                      )
                    }
                  />
                </td>
                <td><strong>{item.title}</strong></td>
                <td><span className="pill lime">{item.type}</span></td>
                <td>
                  {item.series ? `${item.series.title}${item.day_number ? ` · Day ${item.day_number}` : ''}` : '—'}
                </td>
                <td><span className="pill">{item.published ? 'Published' : 'Draft'}</span></td>
                <td>
                  <div className="keys">
                    <Link className="key sm" to={`/admin/resources/${item.id}/edit`}>Edit</Link>
                    <button type="button" className="key sm" onClick={() => onDelete(item)}>Delete</button>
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

export function AdminResourceEditor({ token }: { token: string }) {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [categories, setCategories] = useState<Category[]>([])
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    type: 'guide' as 'guide' | 'tool' | 'download',
    title: '',
    slug: '',
    summary: '',
    body: '',
    category_id: '',
    series_id: '',
    day_number: '',
    cover_url: '',
    external_url: '',
    download_url: '',
    carousel_images: [] as string[],
    published: false,
    steps: [] as ResourceStep[]
  })

  useUnsavedChanges(dirty)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      adminFetch<{ items: Category[] }>('/categories', token),
      adminFetch<{ items: Series[] }>('/series', token),
      isEdit ? adminFetch<{ item: Resource }>(`/resources/${id}`, token) : Promise.resolve(null)
    ])
      .then(([cats, sers, res]) => {
        setCategories(cats.items)
        setSeriesList(sers.items)
        if (res?.item) {
          const r = res.item
          setForm({
            type: r.type,
            title: r.title,
            slug: r.slug,
            summary: r.summary,
            body: r.body,
            category_id: r.category_id || '',
            series_id: r.series_id || '',
            day_number: r.day_number ? String(r.day_number) : '',
            cover_url: r.cover_url || '',
            carousel_images: Array.isArray((r as Resource & { carousel_images?: string[] }).carousel_images)
              ? (r as Resource & { carousel_images?: string[] }).carousel_images!
              : [],
            external_url: r.external_url || '',
            download_url: r.download_url || '',
            published: r.published,
            steps: Array.isArray(r.steps) ? r.steps : []
          })
        }
        setError('')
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
      const payload = {
        ...form,
        category_id: form.category_id || null,
        series_id: form.series_id || null,
        day_number: form.day_number ? Number(form.day_number) : null,
        cover_url: form.cover_url || null,
        carousel_images: form.carousel_images,
        external_url: form.external_url || null,
        download_url: form.download_url || null
      }
      if (isEdit) {
        await adminFetch(`/resources/${id}`, token, { method: 'PUT', body: JSON.stringify(payload) })
        setDirty(false)
        setSuccess('Resource updated.')
      } else {
        const res = await adminFetch<{ item: Resource }>('/resources', token, {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        setDirty(false)
        navigate(`/admin/resources/${res.item.id}/edit`)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading resource editor…" />

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title={`${isEdit ? 'Edit' : 'New'} Resource — Stashcap Studio`} />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>{isEdit ? 'Edit Resource' : 'New Resource'}</h1>
        <div className="keys">
          <Link className="key" to="/admin/resources">Back</Link>
          <button className="key blue" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Resource'}
          </button>
        </div>
      </div>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <label className="field">
            Type
            <select className="select" value={form.type} onChange={(e) => update('type', e.target.value as 'guide' | 'tool' | 'download')}>
              <option value="guide">Guide</option>
              <option value="tool">Tool</option>
              <option value="download">Download</option>
            </select>
          </label>

          <label className="field">
            Category
            <select className="select" value={form.category_id} onChange={(e) => update('category_id', e.target.value)}>
              <option value="">None</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label className="field">
            Series
            <select className="select" value={form.series_id} onChange={(e) => update('series_id', e.target.value)}>
              <option value="">None</option>
              {seriesList.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </label>

          <label className="field">
            Day Number
            <input className="input" type="number" min={1} placeholder="e.g. 1" value={form.day_number} onChange={(e) => update('day_number', e.target.value)} />
          </label>
        </div>

        <label className="field">
          Title
          <input className="input" required value={form.title} onChange={(e) => update('title', e.target.value)} />
        </label>

        <label className="field">
          Preview Images (upload for carousel preview)
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={async (e) => {
              const files = Array.from(e.target.files || [])
              if (!files.length || !supabase) return
              setSaving(true)
              setError('')
              try {
                const uploaded: string[] = []
                for (const file of files) {
                  const signed = await adminFetch<{ bucket: string; path: string; token: string; publicUrl: string }>(
                    '/media/sign',
                    token,
                    {
                      method: 'POST',
                      body: JSON.stringify({
                        filename: file.name,
                        mime_type: file.type,
                        size_bytes: file.size,
                        bucket: 'media'
                      })
                    }
                  )
                  const { error: upErr } = await supabase.storage
                    .from(signed.bucket)
                    .uploadToSignedUrl(signed.path, signed.token, file)
                  if (upErr) throw upErr
                  uploaded.push(signed.publicUrl)
                }
                const nextImages = [...form.carousel_images, ...uploaded]
                update('carousel_images', nextImages)
                if (nextImages.length > 0 && !form.cover_url) {
                  update('cover_url', nextImages[0])
                }
                setSuccess(`Uploaded ${uploaded.length} preview image(s).`)
              } catch (err) {
                setError((err as Error).message)
              } finally {
                setSaving(false)
              }
            }}
          />
          {form.carousel_images.length > 0 && (
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
              {form.carousel_images.map((url, idx) => (
                <div key={url + idx} style={{ display: 'grid', gap: '0.25rem', justifyItems: 'center' }}>
                  <img
                    src={url}
                    alt={`Slide ${idx + 1}`}
                    style={{ width: '100px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                  <div style={{ display: 'flex', gap: '0.25rem', fontSize: '12px' }}>
                    <span>#{idx + 1}</span>
                    {idx > 0 && (
                      <button
                        type="button"
                        className="key sm"
                        onClick={() => {
                          const arr = [...form.carousel_images]
                          ;[arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]
                          update('carousel_images', arr)
                        }}
                      >
                        ←
                      </button>
                    )}
                    {idx < form.carousel_images.length - 1 && (
                      <button
                        type="button"
                        className="key sm"
                        onClick={() => {
                          const arr = [...form.carousel_images]
                          ;[arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]]
                          update('carousel_images', arr)
                        }}
                      >
                        →
                      </button>
                    )}
                    <button
                      type="button"
                      className="key sm"
                      onClick={() => update('carousel_images', form.carousel_images.filter((_, i) => i !== idx))}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </label>

        <label className="field">
          Download URL (PDF or Google Drive link)
          <input className="input" placeholder="https://..." value={form.download_url} onChange={(e) => update('download_url', e.target.value)} />
        </label>

        <details style={{ border: '1px solid var(--divider)', borderRadius: '12px', padding: '0.85rem 1rem' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Optional / Advanced fields (Slug, Summary, Body, Cover, Steps)</summary>
          <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
            <label className="field">
              Slug (leave blank to auto-generate)
              <input className="input" value={form.slug} onChange={(e) => update('slug', e.target.value)} />
            </label>

            <label className="field">
              Summary
              <textarea className="textarea" value={form.summary} onChange={(e) => update('summary', e.target.value)} />
            </label>

            <label className="field">
              Body (HTML)
              <textarea className="textarea" style={{ minHeight: '140px' }} value={form.body} onChange={(e) => update('body', e.target.value)} />
            </label>

            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <label className="field">
                Cover Image URL
                <input className="input" value={form.cover_url} onChange={(e) => update('cover_url', e.target.value)} />
              </label>
              <label className="field">
                External Link URL
                <input className="input" value={form.external_url} onChange={(e) => update('external_url', e.target.value)} />
              </label>
            </div>

            <div>
              <div className="keys" style={{ justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong>Steps</strong>
                <button
                  type="button"
                  className="key sm"
                  onClick={() => update('steps', [...form.steps, { title: '', detail: '' }])}
                >
                  + Add step
                </button>
              </div>
              {form.steps.map((step, idx) => (
                <div key={idx} className="card" style={{ marginBottom: '0.65rem', display: 'grid', gap: '0.5rem' }}>
                  <input
                    className="input"
                    placeholder={`Step ${idx + 1} title`}
                    value={step.title}
                    onChange={(e) => {
                      const next = [...form.steps]
                      next[idx] = { ...next[idx], title: e.target.value }
                      update('steps', next)
                    }}
                  />
                  <textarea
                    className="textarea"
                    placeholder="Step detail"
                    value={step.detail}
                    onChange={(e) => {
                      const next = [...form.steps]
                      next[idx] = { ...next[idx], detail: e.target.value }
                      update('steps', next)
                    }}
                  />
                  <button
                    type="button"
                    className="key sm"
                    style={{ width: 'fit-content' }}
                    onClick={() => update('steps', form.steps.filter((_, i) => i !== idx))}
                  >
                    Remove step
                  </button>
                </div>
              ))}
            </div>
          </div>
        </details>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <input type="checkbox" checked={form.published} onChange={(e) => update('published', e.target.checked)} />
          Published (visible on public site)
        </label>
      </div>
    </form>
  )
}
