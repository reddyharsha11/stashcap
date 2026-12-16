import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/api'
import { SeoHead } from '../components/SeoHead'

export function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) {
      setError('Supabase client is not configured in .env')
      return
    }
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    navigate('/admin')
  }

  return (
    <div className="section container" style={{ maxWidth: '440px' }}>
      <SeoHead title="Studio Login — Stashcap" />
      <form className="card" onSubmit={onSubmit} style={{ display: 'grid', gap: '1rem', padding: '2rem' }}>
        <span className="pill lime" style={{ width: 'fit-content' }}>Stashcap Studio</span>
        <h1>Sign in</h1>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <label className="field">
          Email
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          Password
          <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="key blue lg" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
          <Link to="/admin/forgot-password">Forgot password?</Link>
          <Link to="/">Back to site</Link>
        </div>
      </form>
    </div>
  )
}

export function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return setError('Supabase client is not configured')
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/reset-password`
    })
    setLoading(false)
    if (err) return setError(err.message)
    setSent(true)
  }

  return (
    <div className="section container" style={{ maxWidth: '440px' }}>
      <SeoHead title="Reset Password — Stashcap Studio" />
      <form className="card" onSubmit={onSubmit} style={{ display: 'grid', gap: '1rem', padding: '2rem' }}>
        <h1>Reset password</h1>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {sent ? (
          <div className="success-banner">Check your email for a password reset link.</div>
        ) : (
          <>
            <label className="field">
              Staff email
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="key blue" type="submit" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        )}
        <Link to="/admin/login">Back to login</Link>
      </form>
    </div>
  )
}

export function AdminResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return setError('Supabase client is not configured')
    if (password.length < 8) return setError('Password must be at least 8 characters')
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (err) return setError(err.message)
    setDone(true)
  }

  return (
    <div className="section container" style={{ maxWidth: '440px' }}>
      <SeoHead title="Set New Password — Stashcap Studio" />
      <form className="card" onSubmit={onSubmit} style={{ display: 'grid', gap: '1rem', padding: '2rem' }}>
        <h1>Choose new password</h1>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {done ? (
          <>
            <div className="success-banner">Password updated successfully.</div>
            <Link className="key blue" to="/admin">Go to Studio</Link>
          </>
        ) : (
          <>
            <label className="field">
              New password
              <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button className="key blue" type="submit" disabled={loading}>
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </>
        )}
      </form>
    </div>
  )
}
