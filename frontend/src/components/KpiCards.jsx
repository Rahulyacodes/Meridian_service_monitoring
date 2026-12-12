import { reveal } from '../reveal.js'
import { lazy, Suspense } from 'react'
import { CircleX, Percent, Timer } from 'lucide-react'
import { formatLatency, formatNumber, formatRate } from '../formatters.js'
import Change from './Change.jsx'

const Sparkline = lazy(() => import('./Sparkline.jsx'))

function KpiCard({ title, icon: Icon, accent, value, previous, change, points, service, trend, metric }) {
  return (
    <article ref={reveal} className={`panel panel-accent relative overflow-hidden px-4 py-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:py-[18px] lg:px-5 xl:px-6 ${accent}`}>
      <div className="relative flex flex-wrap items-center gap-2 lg:gap-2.5">
        <span className={`rounded-[10px] bg-current/10 p-1.5 ring-1 ring-current/15 ${accent}`}>
          <Icon aria-hidden="true" size={17} strokeWidth={2.1} />
        </span>
        <h2 className="text-sm font-[550] text-body">{title}</h2>
        {service && (
          <span className="rounded-full bg-inset px-2 py-0.5 text-xs font-medium text-muted">
            <span className="sr-only">Highest median daily p95 for </span>{service}
          </span>
        )}
      </div>
      <div className="relative mt-1 mb-1 flex items-center justify-between gap-2 md:mt-2 md:mb-1.5">
        <p className="whitespace-nowrap text-[2rem] font-semibold leading-tight tracking-[-0.05em] text-ink tabular-nums lg:text-4xl xl:text-[2.5rem]">
          {value}
        </p>
        <div className={`h-11 w-[39%] md:h-13 min-w-0 ${accent}`}>
          <Suspense fallback={null}>
            <Sparkline data={trend} metric={metric} />
          </Suspense>
        </div>
      </div>
      {previous && (
        <p className="relative flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted tabular-nums xl:text-[13px]">
          <Change value={change} points={points} />
          {previous !== '—' && <span>vs {previous} <span className="md:max-xl:sr-only">previous period</span></span>}
        </p>
      )}
    </article>
  )
}

export default function KpiCards({ dashboard }) {
  const { summary, daily, previousPeriod, service } = dashboard
  const { current, previous, changes, latencyService } = summary

  return (
    <section aria-label="Performance metrics" className="grid gap-3 sm:gap-4 md:grid-cols-3">
      <KpiCard
        title="Error rate" icon={Percent} accent="text-rate"
        value={formatRate(current.errorRate)} previous={previousPeriod && formatRate(previous.errorRate)}
        change={changes.errorRatePoints} points
        trend={daily} metric="errorRate"
      />
      <KpiCard
        title={<abbr className="no-underline" title="Median of the daily 95th percentile response times">P95 latency</abbr>}
        icon={Timer} accent="text-latency"
        service={service ? null : latencyService}
        value={formatLatency(current.medianDailyP95Ms)} previous={previousPeriod && formatLatency(previous.medianDailyP95Ms)}
        change={changes.latencyPercent}
        trend={daily} metric="summaryP95Ms"
      />
      <KpiCard
        title="Failed requests" icon={CircleX} accent="text-failures"
        value={formatNumber(current.errors)} previous={previousPeriod && formatNumber(previous.errors)}
        change={changes.errorsPercent}
        trend={daily} metric="errors"
      />
    </section>
  )
}
