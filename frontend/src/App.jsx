import { lazy, Suspense, useRef, useState } from 'react'
import { CalendarDays, Clock3 } from 'lucide-react'
import DataCoverage from './components/DataCoverage.jsx'
import DateFilter from './components/DateFilter.jsx'
import InsightBanner from './components/InsightBanner.jsx'
import KpiCards from './components/KpiCards.jsx'
import ServiceFilter from './components/ServiceFilter.jsx'
import ServiceTable from './components/ServiceTable.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { formatDate, formatPeriod } from './formatters.js'
import { useApi } from './useApi.js'

const TrendCharts = lazy(() => import('./components/TrendCharts.jsx'))

function DashboardContent({ loading, failed, dashboard, onRetry, onSelectService }) {
  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        Couldn’t load the dashboard.
        <button className="cursor-pointer font-semibold text-accent underline" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }
  if (loading && !dashboard) {
    return <p role="status" className="loading-note text-sm text-muted">Loading service data…</p>
  }
  if (!dashboard.summary) return <p role="status">No service data available.</p>

  if (!dashboard.summary.current.observations) {
    return <p role="status">No records for this selection. Try another date or service.</p>
  }

  // Keep the previous layout in place while a new filter request is in flight.
  const selection = JSON.stringify([dashboard.service, dashboard.period])
  return (
    <div key={selection} aria-busy={loading} inert={loading} className="dashboard grid grid-cols-1 gap-3 sm:gap-4">
      <KpiCards dashboard={dashboard} />
      <InsightBanner dashboard={dashboard} onSelectService={onSelectService} />
      {(dashboard.daily.length > 1 || !dashboard.service) && (
        <Suspense fallback={<p role="status" className="loading-note h-80 text-sm text-muted">Loading trends…</p>}>
          <TrendCharts dashboard={dashboard} />
        </Suspense>
      )}
      <ServiceTable dashboard={dashboard} onSelectService={onSelectService} />
      <DataCoverage dashboard={dashboard} />
    </div>
  )
}

export default function App() {
  const overview = useRef(null)
  const [service, setService] = useState('')
  const [range, setRange] = useState({ days: 7 })
  const [retry, setRetry] = useState(0)
  const options = useApi('/api/services', retry)
  const query = new URLSearchParams(range)
  if (service) query.set('service', service)
  const dashboard = useApi(`/api/dashboard?${query}`, retry)
  const { period, previousPeriod, available } = dashboard.data ?? {}

  function showService(name) {
    setService(name)
    overview.current.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-panel/95 backdrop-blur-xl dark:bg-canvas/95">
        <div className="intro mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-8">
          <div className="flex items-center gap-3">
            <img src="/meridian.svg" width="38" height="38" alt="" className="size-[38px] shrink-0 rounded-[12px] shadow-sm ring-1 ring-black/5" />
            <div className="flex flex-col leading-none">
              <span className="brand-word text-[1.4rem] font-semibold text-ink">
                Meridian<span className="text-accent">.</span>
              </span>
              <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-muted sm:block">
                Service monitoring
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {available && (
              <div className="flex items-center gap-2 text-right text-xs text-muted max-[350px]:sr-only sm:text-sm">
                <Clock3 aria-hidden="true" size={16} className="hidden sm:block" />
                <span>
                  <span className="max-[400px]:sr-only">Data through </span>
                  <time className="block font-medium sm:inline" dateTime={available.to}>{formatDate(available.to)}</time>
                </span>
              </div>
            )}
            <span aria-hidden="true" className="hidden h-8 w-px bg-line sm:block" />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="intro">
            <p className="eyebrow mb-2">Daily performance brief</p>
            <h1 ref={overview} tabIndex={-1} className="font-display text-2xl leading-tight font-semibold tracking-[-0.03em] sm:text-[1.95rem]">
              Performance overview
            </h1>
            {period && (
              <p className="mt-1.5 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                <CalendarDays aria-hidden="true" size={16} />
                <span className="font-medium text-ink">{formatPeriod(period)}</span>
                <span>{previousPeriod ? `vs ${formatPeriod(previousPeriod)}` : 'Not enough history to compare'}</span>
              </p>
            )}
          </div>
          <div className="filters flex shrink-0 flex-col gap-2 min-[370px]:flex-row sm:gap-3">
            <DateFilter value={range} onChange={setRange} available={available} period={period} />
            <ServiceFilter services={options.data?.services ?? []} value={service} onChange={setService} />
          </div>
        </div>

        <DashboardContent
          loading={options.loading || dashboard.loading}
          failed={options.error || dashboard.error}
          dashboard={dashboard.data}
          onRetry={() => setRetry(retry + 1)}
          onSelectService={showService}
        />
      </main>
    </div>
  )
}
