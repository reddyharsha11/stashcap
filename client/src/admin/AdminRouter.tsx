import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/api'
import { Loader } from '../components/Loader'
import { AdminForgotPasswordPage, AdminLoginPage, AdminResetPasswordPage } from './AdminAuth'
import { AdminLayout } from './AdminLayout'
import { AdminDashboard } from './AdminDashboard'
import { AdminAnalytics } from './AdminAnalytics'
import { AdminAboutLinks } from './AdminAboutLinks'
import { AdminResourceEditor, AdminResourcesList } from './AdminResources'
import { AdminSeriesEditor, AdminSeriesList } from './AdminSeries'
import {
  AdminAnalyticsPage,
  AdminCategoriesPage,
  AdminFeaturedPage,
  AdminHeroPage,
  AdminMediaPage,
  AdminPagesEditor,
  AdminProfilePage,
  AdminSettingsPage,
  AdminUsersPage
} from './AdminToolsPages'

export default function AdminRouter() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setReady(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) {
    return (
      <div className="section container">
        <Loader label="Loading Stashcap Studio…" />
      </div>
    )
  }

  const role = (session?.user?.app_metadata?.role as 'admin' | 'editor' | undefined) || 'editor'
  const token = session?.access_token || ''

  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route path="forgot-password" element={<AdminForgotPasswordPage />} />
      <Route path="reset-password" element={<AdminResetPasswordPage />} />

      <Route
        element={
          session ? (
            <AdminLayout role={role} email={session.user.email || ''} />
          ) : (
            <Navigate to="/admin/login" replace />
          )
        }
      >
        <Route index element={<AdminDashboard token={token} />} />
        <Route path="resources" element={<AdminResourcesList token={token} />} />
        <Route path="resources/new" element={<AdminResourceEditor token={token} />} />
        <Route path="resources/:id/edit" element={<AdminResourceEditor token={token} />} />
        <Route path="series" element={<AdminSeriesList token={token} />} />
        <Route path="series/new" element={<AdminSeriesEditor token={token} />} />
        <Route path="series/:id/edit" element={<AdminSeriesEditor token={token} />} />
        <Route path="categories" element={<AdminCategoriesPage token={token} />} />
        <Route path="media" element={<AdminMediaPage token={token} />} />
        <Route path="hero" element={<AdminHeroPage token={token} />} />
        <Route path="featured" element={<AdminFeaturedPage token={token} />} />
        <Route path="pages" element={<AdminPagesEditor token={token} />} />
        <Route
          path="analytics"
          element={role === 'admin' ? <AdminAnalytics token={token} /> : <Navigate to="/admin" replace />}
        />
        <Route
          path="about-links"
          element={role === 'admin' ? <AdminAboutLinks token={token} /> : <Navigate to="/admin" replace />}
        />
        <Route path="profile" element={<AdminProfilePage token={token} />} />
        <Route
          path="users"
          element={role === 'admin' ? <AdminUsersPage token={token} /> : <Navigate to="/admin" replace />}
        />
      </Route>
    </Routes>
  )
}
