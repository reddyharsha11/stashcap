import React, { Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { apiGet, type HeroSettings, type SiteSettings } from './lib/api'
import { PublicLayout } from './components/Layout'
import { IntroReveal } from './components/IntroReveal'
import { Loader } from './components/Loader'
import { HomePage } from './pages/HomePage'
import { ExplorePage } from './pages/ExplorePage'
import { ExploreDetailPage } from './pages/ExploreDetailPage'
import { WorkPage } from './pages/WorkPage'
import { WorkDetailPage } from './pages/WorkDetailPage'
import { AboutPage } from './pages/AboutPage'
import { NotFoundPage } from './pages/NotFoundPage'
import './styles.css'

const AdminRouter = React.lazy(() => import('./admin/AdminRouter'))

function App() {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [hero, setHero] = useState<HeroSettings | null>(null)

  useEffect(() => {
    apiGet<{ settings: SiteSettings | null; hero: HeroSettings | null }>('/settings')
      .then((d) => {
        setSettings(d.settings)
        setHero(d.hero)
      })
      .catch(() => {})
  }, [])

  return (
    <>
      <IntroReveal />
      <BrowserRouter>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense
              fallback={
                <div className="section container">
                  <Loader label="Loading Stashcap Studio…" />
                </div>
              }
            >
              <AdminRouter />
            </Suspense>
          }
        />
        <Route element={<PublicLayout settings={settings} />}>
          <Route path="/" element={<HomePage settings={settings} hero={hero} />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/explore/:slug" element={<ExploreDetailPage />} />
          <Route path="/work" element={<WorkPage settings={settings} />} />
          <Route path="/work/:slug" element={<WorkDetailPage />} />
          <Route path="/about" element={<AboutPage settings={settings} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
