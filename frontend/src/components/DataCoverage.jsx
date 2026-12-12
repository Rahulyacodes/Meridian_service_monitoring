import { reveal } from '../reveal.js'
import { CircleAlert, Database } from 'lucide-react'
import { formatDate } from '../formatters.js'

export default function DataCoverage({ dashboard }) {
  const { summary, period, previousPeriod, dataQuality, service } = dashboard
  const { current, previous, expectedObservations: expected } = summary
  const gaps = dataQuality.missingServiceDays.filter(day =>
    (!service || day.service === service) && day.date >= (previousPeriod ?? period).from && day.date <= period.to
  )

  return (
    <section ref={reveal} className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-[13px] sm:px-5 xl:px-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Database aria-hidden="true" size={16} className="text-muted" />
          Data coverage
        </h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted tabular-nums">
          <span>{current.observations}/{expected} records in selected period</span>
          {previousPeriod && <span>{previous.observations}/{expected} in previous period</span>}
        </p>
      </div>
      {gaps.map(day => (
        <p key={day.date + day.service + day.region} className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
          <CircleAlert aria-hidden="true" size={16} className="shrink-0" />
          {day.service} missing on {formatDate(day.date)}
        </p>
      ))}
    </section>
  )
}
