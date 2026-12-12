import { findInsights } from './insights.js'

function shiftDate(date, days) {
  const day = new Date(date)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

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

function weeklyMetrics(rows, period, latencyService) {
  const week = rows.filter(row => row.date >= period.from && row.date <= period.to)
  const latencies = week
    .filter(row => row.service === latencyService)
    .map(row => row.p95_ms)
    .filter(Number.isFinite)
  const costs = week.map(row => row.cost_usd).filter(Number.isFinite)
  const cents = costs.reduce((sum, cost) => sum + Math.round(cost * 100), 0)

  return {
    ...traffic(week),
    medianDailyP95Ms: median(latencies),
    costUsd: costs.length ? cents / 100 : null,
    observations: week.length,
    latencyObservations: latencies.length,
    costObservations: costs.length,
  }
}

function percentChange(current, previous) {
  if (current == null || !previous) return null
  return 100 * (current - previous) / previous
}

function compareWeeks(rows, period, previousPeriod, latencyService) {
  const current = weeklyMetrics(rows, period, latencyService)
  const previous = weeklyMetrics(rows, previousPeriod, latencyService)
  const pairs = new Set(rows.map(row => JSON.stringify([row.service, row.region])))
  return {
    current,
    previous,
    expectedObservationsPerWeek: 7 * pairs.size,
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

function dailyTrend(rows, firstDate, lastDate, summaryService) {
  const byDate = Map.groupBy(rows, row => row.date)
  const daily = []
  for (let date = firstDate; date <= lastDate; date = shiftDate(date, 1)) {
    const day = byDate.get(date) ?? []
    const slowest = day.filter(row => row.p95_ms != null).sort((a, b) => b.p95_ms - a.p95_ms)[0]
    daily.push({
      date,
      ...traffic(day),
      p95Ms: slowest?.p95_ms ?? null,
      latencyService: slowest?.service ?? null,
      // The latency card follows one service, even on days another service was slower.
      summaryP95Ms: day.find(row => row.service === summaryService)?.p95_ms ?? null,
      observations: day.length,
    })
  }
  return daily
}

export function buildAnalytics(records, service = null) {
  // Anchor both weeks to the dataset so a missing day never shifts a service's window.
  if (!records.length) return null
  const dates = records.map(row => row.date).sort()
  const latest = dates.at(-1)
  const period = { from: shiftDate(latest, -6), to: latest }
  const previousPeriod = { from: shiftDate(latest, -13), to: shiftDate(latest, -7) }
  const rows = service === null ? records : records.filter(row => row.service === service)
  if (!rows.length) return null

  const services = []
  for (const [name, group] of Map.groupBy(rows, row => row.service)) {
    services.push({ service: name, ...compareWeeks(group, period, previousPeriod, name) })
  }

  // Compare the current slowest service with its own previous week, even if rankings changed.
  const slowest = services
    .filter(entry => entry.current.medianDailyP95Ms != null)
    .sort((a, b) => b.current.medianDailyP95Ms - a.current.medianDailyP95Ms)[0]
  const latencyService = service ?? slowest?.service ?? null
  const summary = compareWeeks(rows, period, previousPeriod, latencyService)
  return {
    period,
    previousPeriod,
    summary,
    insights: findInsights(services, service === null ? summary.current.errors : null),
    services,
    daily: dailyTrend(rows, dates[0], latest, latencyService),
  }
}
