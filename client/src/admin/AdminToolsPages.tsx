import { useEffect, useState } from 'react'
import {
  adminFetch,
  apiGet,
  supabase,
  type Category,
  type FeaturedPost,
  type HeroSettings,
  type SiteSettings
} from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'
import { useUnsavedChanges } from './useUnsavedChanges'

/* =========================================================
   CATEGORIES
   ========================================================= */
export function AdminCategoriesPage({ token }: { token: string }) {
  const [items, setItems] = useState<Category[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    adminFetch<{ items: Category[] }>('/categories', token)
      .then((d) => { setItems(d.items); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setDescription('')
    setSortOrder(0)
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const body = JSON.stringify({ name, description, sort_order: sortOrder })
      if (editingId) {
        await adminFetch(`/categories/${editingId}`, token, { method: 'PUT', body })
        setSuccess('Category updated.')
      } else {
        await adminFetch('/categories', token, { method: 'POST', body })
        setSuccess('Category created.')
      }
      resetForm()
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const onDelete = async (c: Category) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return
    setError('')
    try {
      await adminFetch(`/categories/${c.id}`, token, { method: 'DELETE' })
      setSuccess(`Deleted "${c.name}".`)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Categories — Stashcap Studio" />
      <h1>Categories</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <form className="card" onSubmit={onSave} style={{ display: 'grid', gap: '0.85rem' }}>
        <h3>{editingId ? 'Edit Category' : 'Add Category'}</h3>
        <div style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: '1fr 140px' }}>
          <input className="input" required placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" type="number" placeholder="Order" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <input className="input" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="keys">
          <button className="key blue" type="submit">{editingId ? 'Update' : 'Create'}</button>
          {editingId && <button className="key" type="button" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      {loading ? <Loader label="Loading categories…" /> : (
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Slug</th><th>Order</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong></td>
                <td>{c.slug}</td>
                <td>{c.sort_order}</td>
                <td>
                  <div className="keys">
                    <button type="button" className="key sm" onClick={() => {
                      setEditingId(c.id); setName(c.name); setDescription(c.description); setSortOrder(c.sort_order)
                    }}>Edit</button>
                    <button type="button" className="key sm" onClick={() => onDelete(c)}>Delete</button>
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

/* =========================================================
   MEDIA LIBRARY (Signed Uploads)
   ========================================================= */
interface MediaItem {
  id: string
  filename: string
  public_url: string
  mime_type: string
  size_bytes: number
}

export function AdminMediaPage({ token }: { token: string }) {
  const [items, setItems] = useState<MediaItem[]>([])
  const [bucket, setBucket] = useState<'media' | 'downloads'>('media')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    adminFetch<{ items: MediaItem[] }>('/media', token)
      .then((d) => { setItems(d.items); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!supabase) return setError('Supabase client not configured')
    setUploading(true)
    setError('')
    setSuccess('')
    try {
      const signed = await adminFetch<{
        bucket: 'media' | 'downloads'
        path: string
        token: string
        publicUrl: string
      }>('/media/sign', token, {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
          bucket
        })
      })

      const { error: upErr } = await supabase.storage
        .from(signed.bucket)
        .uploadToSignedUrl(signed.path, signed.token, file)
      if (upErr) throw upErr

      await adminFetch('/media', token, {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          storage_path: signed.path,
          public_url: signed.publicUrl,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size
        })
      })
      setSuccess(`Uploaded "${file.name}".`)
      load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const onDelete = async (m: MediaItem) => {
    if (!window.confirm(`Delete "${m.filename}"?`)) return
    try {
      await adminFetch(`/media/${m.id}`, token, { method: 'DELETE' })
      setSuccess(`Deleted "${m.filename}".`)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Media — Stashcap Studio" />
      <h1>Media &amp; Files</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <div className="card keys" style={{ justifyContent: 'space-between' }}>
        <div className="keys">
          <label className="field" style={{ minWidth: '180px' }}>
            Target Bucket
            <select className="select" value={bucket} onChange={(e) => setBucket(e.target.value as 'media' | 'downloads')}>
              <option value="media">media (images &amp; videos)</option>
              <option value="downloads">downloads (kits, pdf, zip)</option>
            </select>
          </label>
          <label className="key blue" style={{ marginTop: '1.25rem' }}>
            {uploading ? 'Uploading…' : 'Upload File'}
            <input type="file" hidden disabled={uploading} onChange={onUpload} />
          </label>
        </div>
      </div>

      {loading ? <Loader label="Loading media…" /> : items.length === 0 ? (
        <div className="card"><p style={{ margin: 0 }}>No uploaded files yet.</p></div>
      ) : (
        <div className="grid-3">
          {items.map((m) => (
            <div key={m.id} className="card" style={{ display: 'grid', gap: '0.6rem' }}>
              {m.mime_type.startsWith('image/') && (
                <img src={m.public_url} alt={m.filename} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', border: '1.5px solid var(--navy)' }} />
              )}
              <strong style={{ wordBreak: 'break-word' }}>{m.filename}</strong>
              <span className="pill">{Math.round(m.size_bytes / 1024)} KB</span>
              <div className="keys">
                <button
                  type="button"
                  className="key sm"
                  onClick={() => {
                    navigator.clipboard.writeText(m.public_url)
                    setSuccess('Copied URL to clipboard.')
                  }}
                >
                  Copy URL
                </button>
                <button type="button" className="key sm" onClick={() => onDelete(m)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* =========================================================
   HERO EDITOR
   ========================================================= */
export function AdminHeroPage({ token }: { token: string }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    headline: 'A keyboard full of useful things.',
    highlight_word: 'useful',
    description: '',
    primary_cta_label: 'Explore Resources',
    primary_cta_href: '/explore',
    secondary_cta_label: 'About the Creator',
    secondary_cta_href: '/about',
    desktop_video_url: '',
    mobile_video_url: '',
    poster_url: ''
  })

  useUnsavedChanges(dirty)

  useEffect(() => {
    adminFetch<{ hero: HeroSettings | null }>('/hero', token)
      .then((d) => {
        if (d.hero) {
          setForm({
            headline: d.hero.headline,
            highlight_word: d.hero.highlight_word,
            description: d.hero.description,
            primary_cta_label: d.hero.primary_cta_label,
            primary_cta_href: d.hero.primary_cta_href,
            secondary_cta_label: d.hero.secondary_cta_label,
            secondary_cta_href: d.hero.secondary_cta_href,
            desktop_video_url: d.hero.desktop_video_url,
            mobile_video_url: d.hero.mobile_video_url,
            poster_url: d.hero.poster_url
          })
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  const update = <K extends keyof typeof form>(key: K, val: string) => {
    setDirty(true)
    setForm((p) => ({ ...p, [key]: val }))
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await adminFetch('/hero', token, { method: 'PUT', body: JSON.stringify(form) })
      setDirty(false)
      setSuccess('Hero settings saved.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading hero settings…" />

  return (
    <form onSubmit={onSave} style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Hero Settings — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Hero Video &amp; Text</h1>
        <button className="key blue" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Hero'}</button>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 220px' }}>
          <label className="field">
            Headline
            <input className="input" required value={form.headline} onChange={(e) => update('headline', e.target.value)} />
          </label>
          <label className="field">
            Lime Highlight Word
            <input className="input" value={form.highlight_word} onChange={(e) => update('highlight_word', e.target.value)} />
          </label>
        </div>
        <label className="field">
          Description
          <textarea className="textarea" value={form.description} onChange={(e) => update('description', e.target.value)} />
        </label>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <label className="field">Primary CTA Label<input className="input" value={form.primary_cta_label} onChange={(e) => update('primary_cta_label', e.target.value)} /></label>
          <label className="field">Primary CTA Path<input className="input" value={form.primary_cta_href} onChange={(e) => update('primary_cta_href', e.target.value)} /></label>
          <label className="field">Secondary CTA Label<input className="input" value={form.secondary_cta_label} onChange={(e) => update('secondary_cta_label', e.target.value)} /></label>
          <label className="field">Secondary CTA Path<input className="input" value={form.secondary_cta_href} onChange={(e) => update('secondary_cta_href', e.target.value)} /></label>
        </div>
        <label className="field">
          Desktop Video URL (optional override; otherwise uses /src/assets/videos/hero-desktop.mp4)
          <input className="input" value={form.desktop_video_url} onChange={(e) => update('desktop_video_url', e.target.value)} />
        </label>
        <label className="field">
          Mobile Video URL (optional override; otherwise uses /src/assets/videos/hero-mobile.mp4)
          <input className="input" value={form.mobile_video_url} onChange={(e) => update('mobile_video_url', e.target.value)} />
        </label>
        <label className="field">
          Poster Image URL (optional override; otherwise uses /src/assets/videos/hero-poster.jpg)
          <input className="input" value={form.poster_url} onChange={(e) => update('poster_url', e.target.value)} />
        </label>
      </div>
    </form>
  )
}

/* =========================================================
   FEATURED POSTS
   ========================================================= */
export function AdminFeaturedPage({ token }: { token: string }) {
  const [items, setItems] = useState<FeaturedPost[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [postUrl, setPostUrl] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [mediaType, setMediaType] = useState<'reel' | 'carousel' | 'post'>('reel')
  const [sortOrder, setSortOrder] = useState(0)
  const [visible, setVisible] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    adminFetch<{ items: FeaturedPost[] }>('/featured', token)
      .then((d) => { setItems(d.items); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const resetForm = () => {
    setEditingId(null); setTitle(''); setCaption(''); setPostUrl(''); setThumbnailUrl('')
    setMediaType('reel'); setSortOrder(0); setVisible(true)
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess('')
    try {
      const body = JSON.stringify({
        title, caption, post_url: postUrl, thumbnail_url: thumbnailUrl || null,
        media_type: mediaType, sort_order: sortOrder, visible
      })
      if (editingId) {
        await adminFetch(`/featured/${editingId}`, token, { method: 'PUT', body })
        setSuccess('Featured post updated.')
      } else {
        await adminFetch('/featured', token, { method: 'POST', body })
        setSuccess('Featured post created.')
      }
      resetForm(); load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const onDelete = async (p: FeaturedPost) => {
    if (!window.confirm(`Delete featured post "${p.title}"?`)) return
    try {
      await adminFetch(`/featured/${p.id}`, token, { method: 'DELETE' })
      setSuccess(`Deleted "${p.title}".`)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Featured Posts — Stashcap Studio" />
      <h1>Featured Instagram Posts</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <form className="card" onSubmit={onSave} style={{ display: 'grid', gap: '0.85rem' }}>
        <h3>{editingId ? 'Edit Featured Post' : 'Add Featured Post'}</h3>
        <div style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: '1fr 160px 120px' }}>
          <input className="input" required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className="select" value={mediaType} onChange={(e) => setMediaType(e.target.value as 'reel' | 'carousel' | 'post')}>
            <option value="reel">Reel</option>
            <option value="carousel">Carousel</option>
            <option value="post">Post</option>
          </select>
          <input className="input" type="number" placeholder="Order" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <input className="input" required placeholder="Instagram Post URL (https://...)" value={postUrl} onChange={(e) => setPostUrl(e.target.value)} />
        <input className="input" placeholder="Thumbnail URL (optional)" value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} />
        <input className="input" placeholder="Short caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Visible
        </label>
        <div className="keys">
          <button className="key blue" type="submit">{editingId ? 'Update' : 'Add Featured'}</button>
          {editingId && <button className="key" type="button" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      {loading ? <Loader label="Loading featured posts…" /> : (
        <table className="admin-table">
          <thead><tr><th>Title</th><th>Type</th><th>Visible</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.title}</strong></td>
                <td><span className="pill lime">{p.media_type}</span></td>
                <td>{p.visible ? 'Yes' : 'Hidden'}</td>
                <td>
                  <div className="keys">
                    <button type="button" className="key sm" onClick={() => {
                      setEditingId(p.id); setTitle(p.title); setCaption(p.caption); setPostUrl(p.post_url)
                      setThumbnailUrl(p.thumbnail_url || ''); setMediaType(p.media_type); setSortOrder(p.sort_order); setVisible(p.visible)
                    }}>Edit</button>
                    <button type="button" className="key sm" onClick={() => onDelete(p)}>Delete</button>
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

/* =========================================================
   PAGES & SOCIALS
   ========================================================= */
export function AdminPagesEditor({ token }: { token: string }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    instagram_handle: '',
    instagram_url: '',
    youtube_url: '',
    twitter_url: '',
    about_title: '',
    about_body: '',
    about_tags_csv: ''
  })

  useUnsavedChanges(dirty)

  useEffect(() => {
    apiGet<{ settings: SiteSettings | null }>('/settings')
      .then((d) => {
        if (d.settings) {
          setForm({
            instagram_handle: d.settings.instagram_handle,
            instagram_url: d.settings.instagram_url,
            youtube_url: d.settings.youtube_url,
            twitter_url: d.settings.twitter_url,
            about_title: d.settings.about_title,
            about_body: d.settings.about_body,
            about_tags_csv: (d.settings.about_tags || []).join(', ')
          })
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const update = <K extends keyof typeof form>(key: K, val: string) => {
    setDirty(true)
    setForm((p) => ({ ...p, [key]: val }))
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    try {
      await adminFetch('/pages', token, {
        method: 'PUT',
        body: JSON.stringify({
          instagram_handle: form.instagram_handle,
          instagram_url: form.instagram_url,
          youtube_url: form.youtube_url,
          twitter_url: form.twitter_url,
          about_title: form.about_title,
          about_body: form.about_body,
          about_tags: form.about_tags_csv.split(',').map((t) => t.trim()).filter(Boolean)
        })
      })
      setDirty(false)
      setSuccess('Pages & socials updated.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading pages…" />

  return (
    <form onSubmit={onSave} style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Pages & Socials — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Pages &amp; Socials</h1>
        <button className="key blue" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <label className="field">About Heading<input className="input" value={form.about_title} onChange={(e) => update('about_title', e.target.value)} /></label>
        <label className="field">About Paragraph<textarea className="textarea" value={form.about_body} onChange={(e) => update('about_body', e.target.value)} /></label>
        <label className="field">About Tags (comma-separated, up to 3)<input className="input" value={form.about_tags_csv} onChange={(e) => update('about_tags_csv', e.target.value)} /></label>
        <label className="field">Instagram Handle (without @)<input className="input" value={form.instagram_handle} onChange={(e) => update('instagram_handle', e.target.value)} /></label>
        <label className="field">Instagram URL<input className="input" value={form.instagram_url} onChange={(e) => update('instagram_url', e.target.value)} /></label>
        <label className="field">YouTube URL<input className="input" value={form.youtube_url} onChange={(e) => update('youtube_url', e.target.value)} /></label>
        <label className="field">X / Twitter URL<input className="input" value={form.twitter_url} onChange={(e) => update('twitter_url', e.target.value)} /></label>
      </div>
    </form>
  )
}

/* =========================================================
   ANALYTICS
   ========================================================= */
export function AdminAnalyticsPage({ token }: { token: string }) {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<{
    summary: { views: number; downloads: number; outbound_clicks: number }
    recent: { event_type: string; path: string; created_at: string }[]
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    adminFetch<typeof data>(`/analytics?days=${days}`, token)
      .then((d) => { setData(d); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token, days])

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Analytics — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Analytics</h1>
        <select className="select" style={{ width: '160px' }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {loading ? <Loader label="Loading analytics…" /> : data && (
        <>
          <div className="grid-3">
            <div className="card"><strong>Views</strong><h2>{data.summary.views}</h2></div>
            <div className="card"><strong>Downloads</strong><h2>{data.summary.downloads}</h2></div>
            <div className="card"><strong>Outbound Clicks</strong><h2>{data.summary.outbound_clicks}</h2></div>
          </div>
          <table className="admin-table">
            <thead><tr><th>Event</th><th>Path</th><th>Time</th></tr></thead>
            <tbody>
              {data.recent.map((r, idx) => (
                <tr key={idx}>
                  <td><span className="pill lime">{r.event_type}</span></td>
                  <td>{r.path || '/'}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}

/* =========================================================
   USERS (Admin Only)
   ========================================================= */
interface StaffProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'editor'
  is_active: boolean
}

export function AdminUsersPage({ token }: { token: string }) {
  const [users, setUsers] = useState<StaffProfile[]>([])
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<'admin' | 'editor'>('editor')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    setLoading(true)
    adminFetch<{ items: StaffProfile[] }>('/users', token)
      .then((d) => { setUsers(d.items); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const onInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess('')
    try {
      await adminFetch('/users/invite', token, {
        method: 'POST',
        body: JSON.stringify({ email, full_name: fullName, role })
      })
      setEmail(''); setFullName(''); setRole('editor')
      setSuccess('Staff invite sent.')
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const toggleUser = async (u: StaffProfile, nextRole: 'admin' | 'editor', nextActive: boolean) => {
    try {
      await adminFetch(`/users/${u.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ role: nextRole, is_active: nextActive })
      })
      setSuccess(`Updated ${u.email}.`)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Users — Stashcap Studio" />
      <h1>Staff Users</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <form className="card" onSubmit={onInvite} style={{ display: 'grid', gap: '0.85rem' }}>
        <h3>Invite Staff Member</h3>
        <div style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: '1fr 1fr 140px' }}>
          <input className="input" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <select className="select" value={role} onChange={(e) => setRole(e.target.value as 'admin' | 'editor')}>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button className="key blue" style={{ width: 'fit-content' }} type="submit">Send Invite</button>
      </form>

      {loading ? <Loader label="Loading users…" /> : (
        <table className="admin-table">
          <thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.email}</strong></td>
                <td>{u.full_name || '—'}</td>
                <td>
                  <select className="select" value={u.role} onChange={(e) => toggleUser(u, e.target.value as 'admin' | 'editor', u.is_active)}>
                    <option value="editor">editor</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td>{u.is_active ? 'Active' : 'Deactivated'}</td>
                <td>
                  <button type="button" className="key sm" onClick={() => toggleUser(u, u.role, !u.is_active)}>
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/* =========================================================
   SEO & GENERAL SETTINGS (Admin Only)
   ========================================================= */
export function AdminSettingsPage({ token }: { token: string }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    creator_name: '',
    seo_title: '',
    seo_description: '',
    og_image_url: ''
  })

  useUnsavedChanges(dirty)

  useEffect(() => {
    apiGet<{ settings: SiteSettings | null }>('/settings')
      .then((d) => {
        if (d.settings) {
          setForm({
            creator_name: d.settings.creator_name,
            seo_title: d.settings.seo_title,
            seo_description: d.settings.seo_description,
            og_image_url: d.settings.og_image_url
          })
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const update = <K extends keyof typeof form>(key: K, val: string) => {
    setDirty(true)
    setForm((p) => ({ ...p, [key]: val }))
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    try {
      await adminFetch('/settings', token, { method: 'PUT', body: JSON.stringify(form) })
      setDirty(false)
      setSuccess('Settings saved.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading settings…" />

  return (
    <form onSubmit={onSave} style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="Settings & SEO — Stashcap Studio" />
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h1>Settings &amp; SEO</h1>
        <button className="key blue" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}
      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <label className="field">Creator Name<input className="input" value={form.creator_name} onChange={(e) => update('creator_name', e.target.value)} /></label>
        <label className="field">Default SEO Title<input className="input" value={form.seo_title} onChange={(e) => update('seo_title', e.target.value)} /></label>
        <label className="field">Default SEO Description<textarea className="textarea" value={form.seo_description} onChange={(e) => update('seo_description', e.target.value)} /></label>
        <label className="field">Default OG Image URL<input className="input" value={form.og_image_url} onChange={(e) => update('og_image_url', e.target.value)} /></label>
      </div>
    </form>
  )
}

/* =========================================================
   PROFILE
   ========================================================= */
export function AdminProfilePage({ token }: { token: string }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    adminFetch<{ user: { email: string }; profile: { full_name: string } | null }>('/me', token)
      .then((d) => {
        setEmail(d.user.email)
        setFullName(d.profile?.full_name || '')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    try {
      await adminFetch('/profile', token, { method: 'PUT', body: JSON.stringify({ full_name: fullName }) })
      setSuccess('Profile updated.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading profile…" />

  return (
    <form onSubmit={onSave} style={{ display: 'grid', gap: '1.25rem', maxWidth: '520px' }}>
      <SeoHead title="Profile — Stashcap Studio" />
      <h1>Your Profile</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}
      <div className="card" style={{ display: 'grid', gap: '1rem' }}>
        <label className="field">Email<input className="input" disabled value={email} /></label>
        <label className="field">Full Name<input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
        <button className="key blue" style={{ width: 'fit-content' }} type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save Profile'}
        </button>
      </div>
    </form>
  )
}
