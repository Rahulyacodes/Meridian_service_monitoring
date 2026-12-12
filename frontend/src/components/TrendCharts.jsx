import { useId } from 'react'
import {
  Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatDate, formatLatency, formatNumber, formatRate } from '../formatters.js'
import AreaWithGaps from './AreaWithGaps.jsx'

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
})
const tick = { fill: 'var(--color-muted)', fontSize: 12 }

function DayTooltip({ active, payload, metric }) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null
  const isRate = metric === 'errorRate'

  return (
    <div role="status" className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs leading-5 text-white shadow-lg">
      <p className="mb-1 text-slate-300">{formatDate(day.date)}</p>
      {day[metric] == null ? (
        <p>{isRate && day.requests === 0 ? 'No requests' : 'No data recorded'}</p>
      ) : isRate ? (
        <>
          <p className="font-semibold">{formatRate(day.errorRate)} error rate</p>
          <p>{formatNumber(day.errors)} failures</p>
          <p>{formatNumber(day.requests)} requests</p>
        </>
      ) : (
        <>
          <p className="font-semibold">{formatLatency(day.p95Ms)} p95</p>
          <p>{day.latencyService}</p>
        </>
      )}
    </div>
  )
}

function TrendChart({ daily, title, description, metric, color }) {
  const fillId = useId()
  const latest = daily.at(-1)
  const lastRecorded = daily.findLast(day => day[metric] != null)
  const isRate = metric === 'errorRate'
  const missingDays = daily.filter(day => day[metric] == null && !(isRate && day.requests === 0)).length
  const range = shortDate.formatRange(new Date(daily[0].date), new Date(latest.date))
  const step = Math.ceil((daily.length - 1) / 6)
  const ticks = daily
    .filter((_, index) => index % step === 0 || index === daily.length - 1)
    .map(day => day.date)

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-panel p-5 shadow-xs xl:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <span className="text-xs text-muted">{range}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="text-sm text-muted">{description}</p>
        {missingDays > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 dark:bg-amber-400/10 px-2 text-xs font-medium leading-5 text-amber-800 dark:text-amber-300">
            <span aria-hidden="true" className="w-4 border-t-2 border-dashed" />
            {missingDays} missing {missingDays === 1 ? 'day' : 'days'}
          </span>
        )}
      </div>
      <div className="mt-5 h-52 sm:h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={daily} margin={{ top: 10, right: 8, bottom: 0, left: 0 }} aria-label={title}>
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={color} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="4 4" />
            <XAxis
              dataKey="date" axisLine={false} tickLine={false} tick={tick} tickMargin={10}
              ticks={ticks} tickFormatter={date => shortDate.format(new Date(date))}
              interval="preserveStartEnd" minTickGap={10} padding={{ left: 4, right: 6 }}
            />
            <YAxis
              axisLine={false} tickLine={false} tick={tick} tickMargin={8} width={72}
              tickFormatter={value => isRate ? `${Number(value.toFixed(3))}%` : formatLatency(value)}
            />
            <Tooltip
              content={<DayTooltip metric={metric} />} filterNull={false} isAnimationActive={false}
              cursor={{ stroke: color, strokeDasharray: '4 4', strokeOpacity: 0.65 }}
            />
            <Area
              shape={<AreaWithGaps />}
              type="monotone" dataKey={metric} stroke={color} strokeWidth={2.5}
              fill={`url(#${fillId})`} fillOpacity={1} isAnimationActive={false}
              activeDot={{ fill: color, stroke: 'var(--color-panel)', strokeWidth: 2, r: 5 }}
            />
            {lastRecorded && (
              <ReferenceDot x={lastRecorded.date} y={lastRecorded[metric]} r={4} fill={color} stroke="var(--color-panel)" strokeWidth={1.5} />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export default function TrendCharts({ daily, service }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
      <TrendChart
        daily={daily} metric="errorRate" color="var(--color-rate)" title="Daily error rate"
        description={service ? 'Share of requests that failed' : 'Weighted by requests across all services'}
      />
      <TrendChart
        daily={daily} metric="p95Ms" color="var(--color-latency)" title="Daily p95 latency"
        description={service ? '95th percentile response time' : 'Highest service p95 each day'}
      />
    </div>
  )
}
