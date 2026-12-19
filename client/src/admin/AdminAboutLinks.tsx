import { useEffect, useState } from 'react'
import { adminFetch, apiGet, type SiteSettings } from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

export function AdminAboutLinks({ token }: { token: string }) {
  const [form, setForm] = useState({
    about_likith_instagram_handle: 'ft.likithh',
    about_likith_instagram_url: 'https://instagram.com/ft.likithh',
    about_harsha_linkedin_url: 'https://www.linkedin.com/in/harshavardhanreddy-/',
    about_likith_portrait: '',
    about_harsha_portrait: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    apiGet<{ settings: SiteSettings | null }>('/settings')
      .then((d) => {
        if (d.settings) {
          setForm({
            about_likith_instagram_handle: d.settings.about_likith_instagram_handle || 'ft.likithh',
            about_likith_instagram_url: d.settings.about_likith_instagram_url || 'https://instagram.com/ft.likithh',
            about_harsha_linkedin_url: d.settings.about_harsha_linkedin_url || 'https://www.linkedin.com/in/harshavardhanreddy-/',
            about_likith_portrait: d.settings.about_likith_portrait || '',
            about_harsha_portrait: d.settings.about_harsha_portrait || ''
          })
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.about_likith_instagram_url.startsWith('https://') || !form.about_harsha_linkedin_url.startsWith('https://')) {
      return setError('All social URLs must start with https://')
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await adminFetch('/settings', token, {
        method: 'PUT',
        body: JSON.stringify(form)
      })
      setSuccess('About links updated.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading About links…" />

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <SeoHead title="About Links — Stashcap Studio" />
      <h1>About Links</h1>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}

      <form onSubmit={onSave} className="card" style={{ display: 'grid', gap: '1rem' }}>
        <label className="field">
          Likith Instagram Handle (without @)
          <input
            className="input"
            required
            value={form.about_likith_instagram_handle}
            onChange={(e) => setForm({ ...form, about_likith_instagram_handle: e.target.value })}
          />
        </label>
        <label className="field">
          Likith Instagram URL (https://)
          <input
            className="input"
            type="url"
            required
            value={form.about_likith_instagram_url}
            onChange={(e) => setForm({ ...form, about_likith_instagram_url: e.target.value })}
          />
        </label>
        <label className="field">
          Harshavardhan LinkedIn URL (https://)
          <input
            className="input"
            type="url"
            required
            value={form.about_harsha_linkedin_url}
            onChange={(e) => setForm({ ...form, about_harsha_linkedin_url: e.target.value })}
          />
        </label>
        <label className="field">
          Likith Portrait URL / Path (optional)
          <input
            className="input"
            value={form.about_likith_portrait}
            onChange={(e) => setForm({ ...form, about_likith_portrait: e.target.value })}
          />
        </label>
        <label className="field">
          Harshavardhan Portrait URL / Path (optional)
          <input
            className="input"
            value={form.about_harsha_portrait}
            onChange={(e) => setForm({ ...form, about_harsha_portrait: e.target.value })}
          />
        </label>
        <div>
          <button className="key blue" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save About Links'}
          </button>
        </div>
      </form>
    </div>
  )
}
