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
      <header className="border-b border-line bg-panel dark:bg-canvas">
        <div className="intro mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <img src="/beacon.svg" width="34" height="34" alt="" />
            <span className="text-[1.35rem] font-semibold tracking-[-0.04em]">Beacon</span>
            <span className="ml-2 hidden border-l border-line pl-4 text-sm font-medium text-muted sm:block">
              Service monitoring
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-5">
            {available && (
              <div className="flex items-center gap-2 text-right text-xs text-muted sm:text-sm">
                <Clock3 aria-hidden="true" size={16} className="hidden sm:block" />
                <span>
                  <span className="max-[400px]:sr-only">Data through </span>
                  <time className="block font-medium sm:inline" dateTime={available.to}>{formatDate(available.to)}</time>
                </span>
              </div>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-8 sm:py-6">
        <div className="mb-4 flex flex-col gap-3 sm:mb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="intro">
            <h1 ref={overview} tabIndex={-1} className="text-2xl leading-tight font-[550] tracking-[-0.04em] sm:text-[1.875rem]">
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
