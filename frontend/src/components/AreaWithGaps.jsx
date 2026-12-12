import { useId } from 'react'
import { AreaRevealShape, Curve } from 'recharts'

export default function AreaWithGaps(props) {
  const clipId = useId()
  const { points, type, stroke, strokeWidth } = props
  if (points.every(point => Number.isFinite(point.y))) return <AreaRevealShape {...props} />

  // Both strokes follow the same curve so the slope matches at each join.
  // Cover the dashes with a solid stroke only across runs of recorded days.
  const spans = []
  let start = null
  for (const [index, point] of points.entries()) {
    if (!Number.isFinite(point.y)) continue
    start ??= point.x
    if (!Number.isFinite(points[index + 1]?.y)) {
      if (point.x > start) spans.push({ x: start, width: point.x - start })
      start = null
    }
  }

  return (
    <>
      <defs>
        <clipPath id={clipId}>
          {spans.map(span => <rect key={span.x} {...span} height="100%" />)}
        </clipPath>
      </defs>
      <AreaRevealShape {...props} connectNulls strokeDasharray="3 3" />
      <Curve
        points={points} type={type} connectNulls fill="none"
        stroke={stroke} strokeWidth={strokeWidth} clipPath={`url(#${clipId})`}
      />
    </>
  )
}
