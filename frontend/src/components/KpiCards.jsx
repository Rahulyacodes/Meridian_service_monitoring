import { lazy, Suspense } from 'react'
import { ArrowDownRight, ArrowUpRight, CircleX, Percent, Timer } from 'lucide-react'
import { formatLatency, formatNumber, formatRate } from '../formatters.js'

const Sparkline = lazy(() => import('./Sparkline.jsx'))

function Change({ value, points }) {
  if (value == null) return <span>Change unavailable</span>
  if (value === 0) return <span>Unchanged</span>

  const rising = value > 0
  const Arrow = rising ? ArrowUpRight : ArrowDownRight
  const color = rising ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
  const amount = Math.abs(value)
  const minimum = points ? 0.01 : 0.1
  const label = amount < minimum ? `<${minimum}` : amount.toFixed(points ? 2 : 1)

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 font-semibold ${color}`}>
      <Arrow aria-hidden="true" size={15} strokeWidth={2.5} />
      <span className="sr-only">{rising ? 'Up' : 'Down'} </span>
      {label}{points ? <abbr className="no-underline" title="percentage points">pp</abbr> : '%'}
    </span>
  )
}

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
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums xl:text-[13px]">
        <Change value={change} points={points} />
        {previous !== '—' && <span>vs {previous} <span className="md:max-lg:sr-only">last week</span></span>}
      </p>
    </article>
  )
}

export default function KpiCards({ dashboard }) {
  const { summary, daily, previousPeriod, service } = dashboard
  const { current, previous, changes, latencyService } = summary
  const trend = daily.filter(day => day.date >= previousPeriod.from)

  return (
    <section aria-label="Weekly performance" className="grid gap-4 md:grid-cols-3 xl:gap-5">
      <KpiCard
        title="Error rate" icon={Percent} accent="text-rose-500"
        value={formatRate(current.errorRate)} previous={formatRate(previous.errorRate)}
        change={changes.errorRatePoints} points
        trend={trend} metric="errorRate"
      />
      <KpiCard
        title={<abbr className="no-underline" title="Median of the daily 95th percentile response times">P95 latency</abbr>}
        icon={Timer} accent="text-indigo-600"
        service={service ? null : latencyService}
        value={formatLatency(current.medianDailyP95Ms)} previous={formatLatency(previous.medianDailyP95Ms)}
        change={changes.latencyPercent}
        trend={trend} metric="summaryP95Ms"
      />
      <KpiCard
        title="Failed requests" icon={CircleX} accent="text-orange-500"
        value={formatNumber(current.errors)} previous={formatNumber(previous.errors)}
        change={changes.errorsPercent}
        trend={trend} metric="errors"
      />
    </section>
  )
}
