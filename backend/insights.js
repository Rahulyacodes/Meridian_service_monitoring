// Weekly comparisons use both a relative and an absolute increase so that
// small changes on a low baseline don't trigger an alert.
function increased(current, previous, minimumIncrease) {
  return current != null && previous != null &&
    current >= previous * 1.5 && current >= previous + minimumIncrease
}

export function findInsights(services, totalErrors) {
  const insights = []
  for (const { service, current, previous, expectedObservationsPerWeek } of services) {
    const complete = field => current[field] === expectedObservationsPerWeek &&
      previous[field] === expectedObservationsPerWeek

    const errorRateUp = complete('observations') &&
      increased(current.errorRate, previous.errorRate, 0.5)
    const latencyUp = complete('latencyObservations') &&
      increased(current.medianDailyP95Ms, previous.medianDailyP95Ms, 100)

    if (errorRateUp || latencyUp) {
      insights.push({
        service,
        errorRateUp,
        latencyUp,
        priority: errorRateUp && latencyUp ? 'high' : 'medium',
        errors: current.errors,
        errorShare: totalErrors > 0 ? 100 * current.errors / totalErrors : null,
      })
    }
  }

  // Put services with both issues first, then prioritize the most failures.
  return insights.sort((a, b) => {
    if (a.priority === b.priority) return b.errors - a.errors
    return a.priority === 'high' ? -1 : 1
  })
}
