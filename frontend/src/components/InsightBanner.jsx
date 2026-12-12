import { ArrowRight, TriangleAlert } from 'lucide-react'
import { formatLatency, formatNumber, formatRate } from '../formatters.js'

function Increase({ label, from, to }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      {label}
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {from}
        <ArrowRight aria-hidden="true" size={14} />
        <span className="sr-only">to</span>
        <strong className="font-semibold">{to}</strong>
      </span>
    </span>
  )
}

export default function InsightBanner({ dashboard, onSelectService }) {
  const [alert] = dashboard.insights
  if (!alert) return null

  const { service, priority, errorRateUp, latencyUp, errorShare } = alert
  const { current, previous } = dashboard.services.find(row => row.service === service)
  const colors = priority === 'high'
    ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-200'
    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200'

  return (
    <section aria-label="Service alert" className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 xl:px-6 ${colors}`}>
      <div className="flex min-w-0 items-start gap-3">
        <TriangleAlert aria-hidden="true" size={21} className="mt-0.5 shrink-0" />
        <div>
          <h2 className="font-semibold">
            <span className="inline-block first-letter:uppercase">{service}</span> needs attention
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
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
      </div>
      <button
        className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-current/20 bg-panel px-4 text-sm font-semibold shadow-xs hover:border-current/50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:w-full"
        onClick={() => onSelectService(dashboard.service ? '' : service)}
      >
        {dashboard.service ? 'View all services' : `View ${service}`}
        <ArrowRight aria-hidden="true" size={16} />
      </button>
    </section>
  )
}
