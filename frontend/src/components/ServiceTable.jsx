import { reveal } from '../reveal.js'
import { useState } from 'react'
import { ArrowDownWideNarrow, ArrowUpRight, ChevronDown } from 'lucide-react'
import { formatCost, formatLatency, formatNumber, formatPeriod, formatRate } from '../formatters.js'
import Change from './Change.jsx'

const metrics = [
  { key: 'requests', label: 'Requests', format: formatNumber },
  { key: 'errors', label: 'Failed requests', format: formatNumber },
  { key: 'errorRate', label: 'Error rate', format: formatRate },
  { key: 'errorRatePoints', label: 'Rate change', format: value => <Change value={value} points /> },
  { key: 'medianDailyP95Ms', label: 'Median daily p95', format: formatLatency, count: 'latencyObservations' },
  { key: 'costUsd', label: 'Cost (USD)', format: formatCost, count: 'costObservations' },
]

export default function ServiceTable({ dashboard, onSelectService }) {
  const [sortBy, setSortBy] = useState('errorRate')
  const columns = dashboard.previousPeriod ? metrics : metrics.filter(column => column.key !== 'errorRatePoints')
  const rows = dashboard.services
    .map(({ service, current, changes, expectedObservations }) => ({
      service, ...current, expectedObservations, errorRatePoints: changes.errorRatePoints,
    }))
    .sort((a, b) => (b[sortBy] ?? -Infinity) - (a[sortBy] ?? -Infinity))

  return (
    <section ref={reveal} className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5 xl:px-6">
        <div>
          <h2 id="service-table-title" className="chart-title">Service breakdown</h2>
          <p className="mt-0.5 text-[13px] text-muted">{formatPeriod(dashboard.period)}</p>
        </div>
        {dashboard.service ? (
          <button
            onClick={() => onSelectService('')}
            className="cursor-pointer py-2 text-sm font-medium text-ink hover:text-accent"
          >
            Show all services
          </button>
        ) : (
          <label className="flex items-center gap-2 text-sm whitespace-nowrap text-muted">
            Sort by
            <span className="relative flex items-center">
              <ArrowDownWideNarrow aria-hidden="true" size={16} className="pointer-events-none absolute left-3 hidden sm:block" />
              <select
                value={sortBy}
                onChange={event => setSortBy(event.target.value)}
                className="h-10 cursor-pointer appearance-none rounded-[10px] border border-control bg-panel pr-9 pl-3 font-medium text-ink shadow-xs hover:border-muted focus-visible:outline-accent sm:pl-9"
              >
                {columns.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-3" />
            </span>
          </label>
        )}
      </div>
      <table aria-labelledby="service-table-title" className="w-full text-left text-sm tabular-nums max-lg:block lg:text-right">
        <thead className="border-y border-line bg-inset/70 text-[11px] font-medium uppercase tracking-[0.08em] text-muted max-lg:sr-only">
          <tr>
            <th scope="col" className="px-5 py-3 text-left font-medium xl:px-6">Service</th>
            {columns.map(({ key, label }) => (
              <th key={key} scope="col" aria-sort={!dashboard.service && sortBy === key ? 'descending' : undefined}
                className="px-4 py-3 font-medium last:pr-6 aria-[sort]:font-semibold aria-[sort]:text-accent">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody key={sortBy} className="divide-y divide-line text-body max-lg:block max-lg:border-t max-lg:border-line">
          {rows.map(row => {
            const insight = dashboard.insights?.find(item => item.service === row.service)
            return (
              <tr key={row.service} className="hover:bg-inset/70 focus-within:bg-inset/70 max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-3 max-lg:gap-y-2 max-lg:px-4 sm:max-lg:px-5 max-lg:pt-2 max-lg:pb-4 sm:max-lg:grid-cols-3">
                <th scope="row" className="col-span-full text-left font-semibold lg:px-5 lg:py-2 xl:px-6">
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {dashboard.service ? row.service : (
                      <button
                        className="inline-flex cursor-pointer items-center gap-1 py-2 text-ink hover:text-accent"
                        onClick={() => onSelectService(row.service)}
                      >
                        {row.service}
                        <ArrowUpRight aria-hidden="true" className="text-muted" size={15} />
                      </button>
                    )}
                    {insight && (
                      <span
                        title={insight.priority === 'high'
                          ? 'Error rate and latency both crossed their thresholds'
                          : insight.errorRateUp ? 'Error rate crossed its threshold' : 'Latency crossed its threshold'}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                          insight.priority === 'high'
                            ? 'bg-orange-100 text-orange-800 ring-1 ring-orange-600/10 dark:bg-orange-400/15 dark:text-orange-300'
                            : 'bg-amber-100 text-amber-800 ring-1 ring-amber-600/10 dark:bg-amber-400/15 dark:text-amber-300'
                        }`}
                      >
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        {insight.priority === 'high' ? 'Action' : 'Watch'}
                      </span>
                    )}
                  </span>
                </th>
                {columns.map(({ key, label, format, count }) => (
                  <td key={key} className={`lg:px-4 lg:py-3 lg:last:pr-6 ${key === 'errorRatePoints' ? 'text-xs' : ''}`}>
                    <span aria-hidden="true" className="mb-1 block text-xs text-muted lg:hidden">{label}</span>
                    {format(row[key])}
                    {count && row[count] < row.expectedObservations && (
                      <span className="block text-xs text-amber-800 dark:text-amber-300">
                        {row[count]}/{row.expectedObservations} records
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {dashboard.previousPeriod && (
        <p className="border-t border-line px-4 py-3.5 text-xs text-muted sm:px-5 xl:px-6">
          Rate change is measured in percentage points (pp) against the previous period. Action means both error rate and latency crossed their thresholds. Watch means one did.
        </p>
      )}
    </section>
  )
}
