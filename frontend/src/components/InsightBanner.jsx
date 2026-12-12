import { reveal } from '../reveal.js'
import { ArrowRight, ArrowUpRight, TriangleAlert } from 'lucide-react'
import { formatLatency, formatNumber, formatRate } from '../formatters.js'

function Increase({ label, from, to }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      {label}
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {from}
        <ArrowRight aria-hidden="true" size={14} />
        <span className="sr-only">to</span>
        <strong className="font-semibold text-ink">{to}</strong>
      </span>
    </span>
  )
}

export default function InsightBanner({ dashboard, onSelectService }) {
  const [alert] = dashboard.insights
  if (!alert) return null

  const { service, priority, errorRateUp, latencyUp, errorShare } = alert
  const { current, previous } = dashboard.services.find(row => row.service === service)
  const severity = priority === 'high'
    ? 'bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300'
    : 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'

  return (
    <section ref={reveal} aria-label="Service alert" className="panel flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 xl:px-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 className="flex items-center gap-2.5 text-sm font-semibold">
          <span className={`rounded-full p-2 ${severity}`}>
            <TriangleAlert aria-hidden="true" size={17} />
          </span>
          <span><span className="inline-block first-letter:uppercase">{service}</span> needs attention</span>
        </h2>
        <p className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted xl:border-l xl:border-line xl:pl-6">
          {errorRateUp && (
            <Increase label="Error rate" from={formatRate(previous.errorRate)} to={formatRate(current.errorRate)} />
          )}
          {latencyUp && (
            <Increase label="P95 latency" from={formatLatency(previous.medianDailyP95Ms)} to={formatLatency(current.medianDailyP95Ms)} />
          )}
          {errorShare != null && <span>{Math.round(errorShare)}% of all failures</span>}
          {dashboard.service && <span>{formatNumber(current.errors)} failed requests</span>}
        </p>
      </div>
      <button
        className="inline-flex min-h-10 shrink-0 cursor-pointer sm:min-h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-[13px] font-medium text-panel hover:opacity-85 max-sm:w-full"
        onClick={() => onSelectService(dashboard.service ? '' : service)}
      >
        {dashboard.service ? 'View all services' : `View ${service}`}
        <ArrowUpRight aria-hidden="true" size={15} />
      </button>
    </section>
  )
}
