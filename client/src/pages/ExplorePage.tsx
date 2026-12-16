import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { apiGet, type Category, type Resource, type Series } from '../lib/api'
import { Loader } from '../components/Loader'
import { SeoHead } from '../components/SeoHead'

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState<Resource[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [seriesList, setSeriesList] = useState<Series[]>([])

  const [q, setQ] = useState(searchParams.get('q') || '')
  const [type, setType] = useState(searchParams.get('type') || 'all')
  const [category, setCategory] = useState(searchParams.get('category') || 'all')
  const [series, setSeries] = useState(searchParams.get('series') || 'all')
  const [day, setDay] = useState(searchParams.get('day') || '')
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiGet<{ items: Category[] }>('/categories'),
      apiGet<{ items: Series[] }>('/series')
    ])
      .then(([c, s]) => {
        setCategories(c.items)
        setSeriesList(s.items)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '12', sort })
    if (type !== 'all') params.set('type', type)
    if (category !== 'all') params.set('category', category)
    if (series !== 'all') params.set('series', series)
    if (day.trim()) params.set('day', day.trim())
    if (q.trim()) params.set('q', q.trim())

    apiGet<{ items: Resource[]; totalPages: number }>(`/resources?${params.toString()}`)
      .then((d) => {
        setItems(d.items)
        setTotalPages(Math.max(1, d.totalPages))
        setError('')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [type, category, series, day, q, sort, page])

  const resetFilters = () => {
    setQ('')
    setType('all')
    setCategory('all')
    setSeries('all')
    setDay('')
    setSort('newest')
    setPage(1)
    setSearchParams({})
  }

  return (
    <div className="section container">
      <SeoHead
        title="Explore Resources — Stashcap"
        description="Browse guides, tools, and downloads organised by series, day, and category."
      />
      <h1>Explore Resources</h1>
      <p style={{ color: 'var(--muted)', margin: '0.4rem 0 1.5rem' }}>
        Every guide, tool, and downloadable kit—filterable by type, category, series, and day.
      </p>

      <div className="card" style={{ marginBottom: '1.75rem', display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <label className="field">
            Search
            <input
              className="input"
              type="search"
              placeholder="Search resources…"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
            />
          </label>

          <label className="field">
            Series
            <select
              className="select"
              value={series}
              onChange={(e) => { setSeries(e.target.value); setPage(1) }}
            >
              <option value="all">All series</option>
              {seriesList.map((s) => (
                <option key={s.id} value={s.slug}>{s.title}</option>
              ))}
            </select>
          </label>

          <label className="field">
            Day
            <input
              className="input"
              type="number"
              min={1}
              placeholder="Any day (e.g. 1)"
              value={day}
              onChange={(e) => { setDay(e.target.value); setPage(1) }}
            />
          </label>

          <label className="field">
            Sort
            <select
              className="select"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1) }}
            >
              <option value="newest">Newest first</option>
              <option value="day">By day number</option>
            </select>
          </label>
        </div>

        <div className="field">
          <span>Type</span>
          <div className="keys" role="group" aria-label="Filter by resource type">
            {['all', 'guide', 'tool', 'download'].map((t) => (
              <button
                key={t}
                type="button"
                className="key sm"
                aria-pressed={type === t}
                onClick={() => { setType(t); setPage(1) }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Category</span>
          <div className="keys" role="group" aria-label="Filter by category">
            <button
              type="button"
              className="key sm"
              aria-pressed={category === 'all'}
              onClick={() => { setCategory('all'); setPage(1) }}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className="key sm"
                aria-pressed={category === c.slug}
                onClick={() => { setCategory(c.slug); setPage(1) }}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="error-banner" role="alert" style={{ marginBottom: '1rem' }}>{error}</div>}

      {loading ? (
        <Loader label="Loading resources…" />
      ) : items.length === 0 ? (
        <div className="card">
          <p style={{ marginTop: 0 }}>No resources match those filters.</p>
          <button type="button" className="key blue" onClick={resetFilters}>Reset filters</button>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {items.map((item) => (
              <article key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div className="keys" style={{ gap: '0.4rem' }}>
                  <span className="pill lime">{item.type}</span>
                  {item.series && (
                    <span className="pill">
                      {item.series.title}
                      {item.day_number ? ` · Day ${item.day_number}` : ''}
                    </span>
                  )}
                  {item.category && <span className="pill">{item.category.name}</span>}
                </div>
                <h3>{item.title}</h3>
                <p style={{ margin: 0, color: 'var(--muted)', flexGrow: 1 }}>{item.summary}</p>
                <div>
                  <Link className="key blue sm" to={`/explore/${item.slug}`}>
                    Open <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="keys" style={{ marginTop: '2rem', justifyContent: 'center' }}>
              <button type="button" className="key" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span style={{ fontWeight: 600 }}>Page {page} of {totalPages}</span>
              <button type="button" className="key" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
