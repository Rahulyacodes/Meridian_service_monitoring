import { lazy, Suspense } from 'react'
import { CircleX, Percent, Timer } from 'lucide-react'
import { formatLatency, formatNumber, formatRate } from '../formatters.js'
import Change from './Change.jsx'

const Sparkline = lazy(() => import('./Sparkline.jsx'))

function KpiCard({ title, icon: Icon, accent, value, previous, change, points, service, trend, metric }) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:max-lg:p-3.5 xl:p-6">
      <div className="flex flex-wrap items-center gap-2 lg:gap-2.5">
        <span className={`rounded-lg bg-current/10 p-2 ${accent}`}>
          <Icon aria-hidden="true" size={18} strokeWidth={2.1} />
        </span>
        <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
        {service && (
          <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
            <span className="sr-only">Highest for </span>{service}
          </span>
        )}
      </div>
      <div className="my-3 flex items-center justify-between gap-2">
        <p className="whitespace-nowrap text-[2rem] font-semibold leading-tight tracking-tight lg:text-4xl xl:text-[2.5rem]">
          {value}
        </p>
        <div className={`h-14 w-2/5 min-w-0 ${accent}`}>
          <Suspense fallback={null}>
            <Sparkline data={trend} metric={metric} />
          </Suspense>
        </div>
      </div>
      {previous && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums xl:text-[13px]">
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
    <section aria-label="Performance metrics" className="grid gap-4 md:grid-cols-3 xl:gap-5">
      <KpiCard
        title="Error rate" icon={Percent} accent="text-rose-500"
        value={formatRate(current.errorRate)} previous={previousPeriod && formatRate(previous.errorRate)}
        change={changes.errorRatePoints} points
        trend={daily} metric="errorRate"
      />
      <KpiCard
        title={<abbr className="no-underline" title="Median of the daily 95th percentile response times">P95 latency</abbr>}
        icon={Timer} accent="text-indigo-600"
        service={service ? null : latencyService}
        value={formatLatency(current.medianDailyP95Ms)} previous={previousPeriod && formatLatency(previous.medianDailyP95Ms)}
        change={changes.latencyPercent}
        trend={daily} metric="summaryP95Ms"
      />
      <KpiCard
        title="Failed requests" icon={CircleX} accent="text-orange-500"
        value={formatNumber(current.errors)} previous={previousPeriod && formatNumber(previous.errors)}
        change={changes.errorsPercent}
        trend={daily} metric="errors"
      />
    </section>
  )
}
