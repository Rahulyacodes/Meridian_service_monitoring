import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import GapLines from './GapLines.jsx'

export default function Sparkline({ data, metric }) {
  const fillId = useId()
  if (!data.some(day => Number.isFinite(day[metric]))) return null

  return (
    <div className="h-full" aria-hidden="true" title="Daily trend over both weeks">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} accessibilityLayer={false}>
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.23} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis hide dataKey="date" />
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Area
            dataKey={metric}
            type="monotone"
            stroke="currentColor"
            strokeWidth={2.25}
            fill={`url(#${fillId})`}
            fillOpacity={1}
            isAnimationActive={false}
          />
          <GapLines data={data} metric={metric} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
