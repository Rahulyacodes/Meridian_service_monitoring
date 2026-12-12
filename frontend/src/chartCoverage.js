// The latency card tracks just one service. The daily latency plot uses all services.
export function coverage(day, metric) {
  if (day[metric] == null) {
    if (metric === 'errorRate' && day.requests === 0) return 'idle'
    return 'missing'
  }
  if (metric === 'summaryP95Ms') return 'complete'
  const count = metric === 'p95Ms' ? day.latencyObservations : day.observations
  return count < day.expectedObservations ? 'partial' : 'complete'
}

// Only empty slots need placeholders. Partial days still have a measured value.
export function missingDates(daily, metric) {
  return daily.filter(day => coverage(day, metric) === 'missing').map(day => day.date)
}

// A dashed span runs from the last complete point to the next one.
export function curveSpans(points, metric) {
  const spans = []
  let previous
  let gap = false
  for (const point of points) {
    if (!Number.isFinite(point.y)) {
      gap = true
      continue
    }
    const partial = coverage(point.payload, metric) === 'partial'
    if (previous) {
      const dashed = gap || partial
      const last = spans.at(-1)
      if (last?.dashed === dashed) last.end = point.x
      else spans.push({ start: previous.x, end: point.x, dashed })
    }
    previous = point
    gap = partial
  }
  return spans
}
