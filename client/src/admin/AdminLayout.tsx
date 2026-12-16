import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/api'

interface AdminLayoutProps {
  role: 'admin' | 'editor'
  email: string
}

export function AdminLayout({ role, email }: AdminLayoutProps) {
  const navigate = useNavigate()

  const signOut = async () => {
    await supabase?.auth.signOut()
    navigate('/admin/login')
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div style={{ padding: '0.4rem 0.65rem 1rem', borderBottom: '1px solid rgba(185,196,240,0.2)', marginBottom: '0.5rem' }}>
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>Stashcap Studio</strong>
          <div style={{ fontSize: '0.78rem', color: 'var(--key-edge)', marginTop: '0.2rem', wordBreak: 'break-word' }}>
            {email} ({role})
          </div>
        </div>

        <NavLink to="/admin" end>Overview</NavLink>
        <NavLink to="/admin/resources">Resources</NavLink>
        <NavLink to="/admin/series">Series</NavLink>
        <NavLink to="/admin/categories">Categories</NavLink>
        <NavLink to="/admin/media">Media</NavLink>
        <NavLink to="/admin/hero">Hero</NavLink>
        <NavLink to="/admin/featured">Featured</NavLink>
        <NavLink to="/admin/pages">Pages &amp; Socials</NavLink>
        <NavLink to="/admin/analytics">Analytics</NavLink>
        {role === 'admin' && <NavLink to="/admin/users">Users</NavLink>}
        {role === 'admin' && <NavLink to="/admin/settings">Settings &amp; SEO</NavLink>}
        <NavLink to="/admin/profile">Profile</NavLink>

        <div style={{ marginTop: 'auto', paddingTop: '1rem', display: 'grid', gap: '0.5rem' }}>
          <a href="/" target="_blank" rel="noreferrer">View Public Site</a>
          <button type="button" className="key sm" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
