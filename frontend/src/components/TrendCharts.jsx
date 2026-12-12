import { coverage, missingDates } from '../chartCoverage.js'
import { reveal } from '../reveal.js'
import { useId, useState } from 'react'
import {
  Area, AreaChart, Bar, CartesianGrid, ComposedChart, ReferenceArea, ReferenceDot,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatDate, formatLatency, formatNumber, formatRate } from '../formatters.js'
import AreaWithGaps from './AreaWithGaps.jsx'
import FailureShare from './FailureShare.jsx'

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
})
const tick = { fill: 'var(--color-muted)', fontSize: 12 }
const metrics = {
  errorRate: { label: 'Error rate', color: 'var(--color-rate)', format: value => `${Number(value.toFixed(3))}%` },
  p95Ms: { label: 'P95 latency', color: 'var(--color-latency)', format: formatLatency },
  errors: { label: 'Failures', color: 'var(--color-failures)', format: formatNumber },
}

function DayTooltip({ active, payload, metric }) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null

  return (
    <div role="status" className="rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-xs leading-5 text-white shadow-lg">
      <p className="mb-1 text-neutral-300">{formatDate(day.date)}</p>
      {coverage(day, metric) === 'partial' && (
        <p className="text-amber-300">
          Partial data · {metric === 'p95Ms' ? day.latencyObservations : day.observations}/{day.expectedObservations} records
        </p>
      )}
      {day[metric] == null ? (
        <p>{metric === 'errorRate' && day.requests === 0 ? 'No requests' : 'No data recorded'}</p>
      ) : metric === 'p95Ms' ? (
        <>
          <p className="font-semibold">{formatLatency(day.p95Ms)} p95</p>
          <p>{day.latencyService}</p>
        </>
      ) : (
        <>
          <p className="font-semibold">{formatRate(day.errorRate)} error rate</p>
          <p>{formatNumber(day.errors)} failures</p>
          <p>{formatNumber(day.requests)} requests</p>
        </>
      )}
    </div>
  )
}

// Keep the peak label inside the plot, including on the first and last days.
function Peak({ cx, cy, color, label, at }) {
  const x = at < 0.33 ? -6 : at > 0.67 ? -102 : -54
  return (
    <g className="peak" pointerEvents="none">
      <circle cx={cx} cy={cy} r={10} fill={color} opacity={0.2} />
      <circle cx={cx} cy={cy} r={5} fill={color} stroke="var(--color-panel)" strokeWidth={2} />
      <rect x={cx + x} y={cy - 35} width={108} height={23} rx={11.5} fill="var(--color-ink)" />
      <text x={cx + x + 54} y={cy - 19.5} fontSize={11.5} fontWeight={500} textAnchor="middle" fill="var(--color-panel)">
        Peak {label}
      </text>
    </g>
  )
}

// ReferenceArea spans the date's entire slot, even when Recharts skips a null bar.
const maxBarSize = 36
function MissingBar({ x, y, width, height, fill }) {
  if (!width || !height) return null
  const barWidth = Math.min(maxBarSize, width * 0.8)
  return (
    <rect className="missing-bar" aria-hidden="true" pointerEvents="none"
      x={x + (width - barWidth) / 2} y={y + 1} width={barWidth} height={height - 2}
      rx={4} fill={fill} stroke="var(--color-gap)" strokeDasharray="4 4" strokeWidth={1.5} />
  )
}

function DailyPlot({ daily, metric }) {
  const id = useId()
  const { label, color, format } = metrics[metric]
  const bars = metric === 'errors'
  const Chart = bars ? ComposedChart : AreaChart
  const peak = daily.reduce((best, day) =>
    day[metric] != null && (!best || day[metric] > best[metric]) ? day : best, null)
  const step = Math.ceil((daily.length - 1) / 6)
  const ticks = daily
    .filter((_, index) => index % step === 0 || index === daily.length - 1)
    .map(day => day.date)

  if (!peak) return <p className="py-16 text-center text-sm text-muted">No readings available.</p>

  return (
    <div className="mt-1 h-52 sm:h-58">
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={daily} margin={{ top: bars ? 24 : 38, right: 8, bottom: 0, left: 0 }} aria-label={`Daily ${label.toLowerCase()}`}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.36} />
              <stop offset="100%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
            <pattern id={id + '-dots'} patternUnits="userSpaceOnUse" width="8" height="8">
              <circle cx="4" cy="4" r="1" fill={color} opacity="0.18" />
            </pattern>
            <pattern id={id + '-area'} patternUnits="userSpaceOnUse" width="100%" height="100%">
              <rect width="100%" height="100%" fill={`url(#${id})`} />
              <rect width="100%" height="100%" fill={`url(#${id}-dots)`} />
            </pattern>
            <pattern id={id + '-tiles'} patternUnits="userSpaceOnUse" width="100%" height="9">
              <rect width="100%" height="7" rx="2" fill={color} />
            </pattern>
            <pattern id={id + '-hatch'} patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">
              <rect width="2" height="7" fill="var(--color-gap)" opacity="0.22" />
            </pattern>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="3 4" />
          <XAxis
            dataKey="date" axisLine={false} tickLine={false} tick={tick} tickMargin={10}
            ticks={ticks} tickFormatter={date => shortDate.format(new Date(date))}
            interval="preserveStartEnd" minTickGap={10} padding={bars ? undefined : { left: 4, right: 6 }}
          />
          <YAxis
            axisLine={false} tickLine={false} tick={tick} tickMargin={8} width={metric === 'p95Ms' ? 72 : 58}
            tickFormatter={format} allowDecimals={!bars}
          />
          <Tooltip
            content={<DayTooltip metric={metric} />} filterNull={false} isAnimationActive={false}
            cursor={bars ? { fill: 'var(--color-inset)' } : { stroke: color, strokeDasharray: '4 4', strokeOpacity: 0.65 }}
          />
          {bars && (
            <Bar dataKey={metric} maxBarSize={maxBarSize} fill={`url(#${id}-tiles)`} isAnimationActive={false} />
          )}
          {bars && missingDates(daily, metric).map(date => (
            <ReferenceArea key={date} x1={date} x2={date} shape={<MissingBar />} fill={`url(#${id}-hatch)`} />
          ))}
          {!bars && (
            <Area
              type="monotone" dataKey={metric} shape={<AreaWithGaps metric={metric} />}
              stroke={color} strokeWidth={2.5} fill={`url(#${id}-area)`} fillOpacity={1}
              isAnimationActive={false}
              activeDot={{ fill: color, stroke: 'var(--color-panel)', strokeWidth: 2, r: 5 }}
            />
          )}
          {!bars && (
            <ReferenceDot
              x={peak.date} y={peak[metric]}
              shape={<Peak color={color} at={daily.indexOf(peak) / (daily.length - 1)}
                label={metric === 'errorRate' ? formatRate(peak[metric]) : format(peak[metric])} />}
            />
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  )
}

function TrendPanel({ daily, service, failuresOnly = false }) {
  const [metric, setMetric] = useState(failuresOnly ? 'errors' : 'errorRate')
  const missing = daily.filter(day => coverage(day, metric) === 'missing').length
  const partial = daily.filter(day => coverage(day, metric) === 'partial').length
  const descriptions = {
    errorRate: service ? 'Share of requests that failed' : 'Weighted by requests across all services',
    p95Ms: service ? '95th percentile response time' : 'Highest service p95 each day',
    errors: 'Number of failed requests per day',
  }

  return (
    <section ref={reveal} className="panel p-4 sm:p-5 xl:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="chart-title flex items-center sm:min-h-9">{failuresOnly ? 'Daily failures' : 'Daily trends'}</h2>
        {!failuresOnly && (
          <div role="group" aria-label="Trend metric" className="inline-flex rounded-full bg-inset p-1 ring-1 ring-line/70">
            {Object.entries(metrics).filter(([key]) => !service || key !== 'errors').map(([key, item]) => (
              <button
                key={key} aria-pressed={key === metric} onClick={() => setMetric(key)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium text-muted hover:text-ink aria-pressed:bg-panel aria-pressed:text-ink aria-pressed:shadow-sm sm:px-3 sm:py-1.5 dark:aria-pressed:bg-neutral-700"
              >
                <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: item.color }} />
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
        {descriptions[metric]}
        {[['missing', missing], ['partial', partial]].map(([status, count]) => count > 0 && (
          <span key={status} className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 text-xs font-medium leading-5 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">
            <span aria-hidden="true" className={metric === 'errors'
              ? 'h-3 w-2.5 rounded-xs border border-dashed border-gap'
              : 'w-4 border-t-2 border-dashed border-gap'} />
            {count} {status} {count === 1 ? 'day' : 'days'}
          </span>
        ))}
      </div>
      <DailyPlot key={metric} daily={daily} metric={metric} />
    </section>
  )
}

export default function TrendCharts({ dashboard }) {
  const { daily, service, services, summary } = dashboard
  const hasTrend = daily.length > 1
  return (
    <div className={`grid gap-3 sm:gap-4 ${hasTrend ? 'lg:grid-cols-[1.55fr_minmax(398px,1fr)]' : ''}`}>
      {hasTrend && <TrendPanel daily={daily} service={service} />}
      {service
        ? <TrendPanel daily={daily} service={service} failuresOnly />
        : <FailureShare services={services} totals={summary.current} />}
    </div>
  )
}
