import { useId } from 'react'
import { AreaRevealShape, Curve } from 'recharts'
import { curveSpans } from '../chartCoverage.js'

export default function AreaWithGaps({ metric, compact, gapsOnly, ...props }) {
  const id = useId()
  const { points, type, stroke, strokeWidth } = props
  const spans = curveSpans(points, metric)
  if (!spans.some(span => span.dashed)) {
    return gapsOnly ? null : <AreaRevealShape {...props} />
  }

  // Clip two copies of the very same curve to keep the slope continuous at each join.
  const curve = { points, type, connectNulls: true, fill: 'none', strokeWidth }
  return (
    <>
      <defs>
        {[false, true].map(dashed => (
          <clipPath key={String(dashed)} id={id + dashed}>
            {spans.filter(span => span.dashed === dashed).map(({ start, end }) => (
              <rect key={start} x={start} width={end - start} height="100%" />
            ))}
          </clipPath>
        ))}
      </defs>
      {!gapsOnly && (
        <>
          <AreaRevealShape {...props} connectNulls stroke="none" />
          <Curve {...curve} stroke={stroke} clipPath={`url(#${id}false)`} />
        </>
      )}
      <Curve {...curve} className="gap-curve" stroke="var(--color-gap)"
        strokeDasharray={compact ? '2.5 2.5' : '6 4'} clipPath={`url(#${id}true)`} />
    </>
  )
}
