import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'
import AreaWithGaps from './AreaWithGaps.jsx'

export default function Sparkline({ data, metric }) {
  const fillId = useId()
  if (data.filter(day => Number.isFinite(day[metric])).length < 2) return null

  return (
    <div className="h-full" aria-hidden="true" title="Daily trend for the selected period">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} accessibilityLayer={false}>
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.23} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Area
            shape={<AreaWithGaps metric={metric} compact />}
            dataKey={metric}
            type="monotone"
            stroke="currentColor"
            strokeWidth={2.25}
            fill={`url(#${fillId})`}
            fillOpacity={1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
