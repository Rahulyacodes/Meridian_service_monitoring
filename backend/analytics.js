import { findInsights } from './insights.js'
import { reportingPeriods, shiftDate } from './periods.js'

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  if (!sorted.length) return null
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function traffic(rows) {
  if (!rows.length) return { requests: null, errors: null, errorRate: null }
  const requests = rows.reduce((sum, row) => sum + row.requests, 0)
  const errors = rows.reduce((sum, row) => sum + row.errors, 0)
  return { requests, errors, errorRate: requests ? 100 * errors / requests : null }
}

function periodMetrics(rows, period, latencyService) {
  const selected = period ? rows.filter(row => row.date >= period.from && row.date <= period.to) : []
  const latencies = selected
    .filter(row => row.service === latencyService)
    .map(row => row.p95_ms)
    .filter(Number.isFinite)
  const costs = selected.map(row => row.cost_usd).filter(Number.isFinite)
  const cents = costs.reduce((sum, cost) => sum + Math.round(cost * 100), 0)

  return {
    ...traffic(selected),
    medianDailyP95Ms: median(latencies),
    costUsd: costs.length ? cents / 100 : null,
    observations: selected.length,
    latencyObservations: latencies.length,
    costObservations: costs.length,
  }
}

function percentChange(current, previous) {
  if (current == null || !previous) return null
  return 100 * (current - previous) / previous
}

function comparePeriods(rows, { period, previousPeriod, length }, latencyService) {
  const current = periodMetrics(rows, period, latencyService)
  const previous = periodMetrics(rows, previousPeriod, latencyService)
  const pairs = new Set(rows.map(row => JSON.stringify([row.service, row.region])))
  return {
    current,
    previous,
    expectedObservations: length * pairs.size,
    latencyService,
    changes: {
      errorRatePoints: current.errorRate == null || previous.errorRate == null
        ? null
        : current.errorRate - previous.errorRate,
      errorsPercent: percentChange(current.errors, previous.errors),
      latencyPercent: percentChange(current.medianDailyP95Ms, previous.medianDailyP95Ms),
    },
  }
}

function dailyTrend(rows, firstDate, lastDate, summaryService, expectedObservations) {
  const byDate = Map.groupBy(rows, row => row.date)
  const daily = []
  for (let date = firstDate; date <= lastDate; date = shiftDate(date, 1)) {
    const day = byDate.get(date) ?? []
    const latencies = day.filter(row => row.p95_ms != null)
    const slowest = latencies.sort((a, b) => b.p95_ms - a.p95_ms)[0]
    daily.push({
      date,
      ...traffic(day),
      p95Ms: slowest?.p95_ms ?? null,
      latencyService: slowest?.service ?? null,
      // The latency card follows one service, even on days another service was slower.
      summaryP95Ms: day.find(row => row.service === summaryService)?.p95_ms ?? null,
      observations: day.length,
      latencyObservations: latencies.length,
      expectedObservations,
    })
  }
  return daily
}

export function buildAnalytics(records, service = null, periods = reportingPeriods(records)) {
  if (!periods) return null
  const { available, period, previousPeriod } = periods
  const rows = service === null ? records : records.filter(row => row.service === service)
  if (!rows.length) return null

  const services = []
  for (const [name, group] of Map.groupBy(rows, row => row.service)) {
    services.push({ service: name, ...comparePeriods(group, periods, name) })
  }

  // Compare the current slowest service with its own previous period, even if rankings changed.
  const slowest = services
    .filter(entry => entry.current.medianDailyP95Ms != null)
    .sort((a, b) => b.current.medianDailyP95Ms - a.current.medianDailyP95Ms)[0]
  const latencyService = service ?? slowest?.service ?? null
  const summary = comparePeriods(rows, periods, latencyService)
  return {
    available,
    period,
    previousPeriod,
    summary,
    insights: findInsights(services, service === null ? summary.current.errors : null),
    services,
    daily: dailyTrend(rows, period.from, period.to, latencyService, summary.expectedObservations / periods.length),
  }
}
