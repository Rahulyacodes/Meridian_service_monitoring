import { CircleAlert, Database } from 'lucide-react'
import { formatDate } from '../formatters.js'

export default function DataCoverage({ dashboard }) {
  const { summary, period, previousPeriod, dataQuality, service } = dashboard
  const { current, previous, expectedObservationsPerWeek: expected } = summary
  const gaps = dataQuality.missingServiceDays.filter(day =>
    (!service || day.service === service) && day.date >= previousPeriod.from && day.date <= period.to
  )

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm shadow-xs">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Database aria-hidden="true" size={16} className="text-slate-500" />
          Data coverage
        </h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 tabular-nums">
          <span>{current.observations}/{expected} records this week</span>
          <span>{previous.observations}/{expected} previous week</span>
        </p>
      </div>
      {gaps.map(day => (
        <p key={day.date + day.service + day.region} className="flex items-center gap-1.5 text-amber-800">
          <CircleAlert aria-hidden="true" size={16} className="shrink-0" />
          {day.service} missing on {formatDate(day.date)}
        </p>
      ))}
    </section>
  )
}
