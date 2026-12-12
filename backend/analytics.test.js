import assert from 'node:assert/strict'
import test from 'node:test'
import usage from '../data/service-usage.json' with { type: 'json' }
import { buildAnalytics } from './analytics.js'
import { cleanUsage } from './data.js'
import { reportingPeriods } from './periods.js'

const { records } = cleanUsage(usage)

test('compares the latest two weeks and tracks the same service for latency', () => {
  const { period, previousPeriod, summary, services, daily } = buildAnalytics(records)
  assert.deepEqual(period, { from: '2026-10-24', to: '2026-10-30' })
  assert.deepEqual(previousPeriod, { from: '2026-10-17', to: '2026-10-23' })
  assert.equal(services.length, 8)
  assert.equal(daily.length, 7)
  assert.equal(summary.current.requests, 10454127)
  assert.equal(summary.current.errors, 62655)
  assert.equal(summary.previous.errors, 34393)
  assert.equal(summary.current.costUsd, 3974.71)
  assert.equal(summary.latencyService, 'search')
  assert.equal(summary.current.medianDailyP95Ms, 1102)
  assert.equal(summary.previous.medianDailyP95Ms, 264)
  assert.equal(summary.changes.latencyPercent.toFixed(1), '317.4')
  assert.equal(summary.previous.observations, 55)
  assert.equal(summary.expectedObservations, 56)
})

test('filtering to search updates totals, comparisons and chart data together', () => {
  const { summary, services, daily } = buildAnalytics(records, 'search')
  assert.equal(services.length, 1)
  assert.equal(summary.current.requests, 1564182)
  assert.equal(summary.current.errors, 42156)
  assert.equal(summary.current.errorRate.toFixed(2), '2.70')
  assert.equal(summary.previous.errorRate.toFixed(2), '0.84')
  assert.equal(summary.changes.errorRatePoints.toFixed(2), '1.85')
  assert.equal(summary.changes.errorsPercent.toFixed(1), '212.4')
  assert.equal(daily.at(-1).errors, 9911)
  assert.equal(daily.at(-1).p95Ms, 1389)
})

test('the latency card follows search even when reports was slower on a given day', () => {
  const { summary, daily } = buildAnalytics(records)
  const day = daily.find(entry => entry.date === '2026-10-24')
  assert.equal(summary.latencyService, 'search')
  assert.equal(day.latencyService, 'reports')
  assert.equal(day.p95Ms, 993)
  assert.equal(day.summaryP95Ms, 765)
})

test('keeps the gateway gap visible and averages the middle two latency values', () => {
  const { summary } = buildAnalytics(records, 'web-gateway')
  const { daily } = buildAnalytics(records, 'web-gateway', reportingPeriods(records, { days: '14' }))
  const gap = daily.find(day => day.date === '2026-10-19')
  assert.equal(gap.requests, null)
  assert.equal(gap.p95Ms, null)
  assert.equal(gap.summaryP95Ms, null)
  assert.equal(summary.previous.observations, 6)
  assert.equal(summary.previous.medianDailyP95Ms, 44.5)
})

test('uses total requests for error rate and skips unavailable metrics', () => {
  const { summary } = buildAnalytics([
    { ...records[0], date: '2026-11-01', requests: 900, errors: 9, p95_ms: null, cost_usd: null },
    { ...records[0], date: '2026-10-31', requests: 100, errors: 10, p95_ms: 200, cost_usd: 5 },
  ])
  assert.equal(summary.current.errorRate, 1.9)
  assert.equal(summary.current.medianDailyP95Ms, 200)
  assert.equal(summary.current.costUsd, 5)
  assert.equal(summary.current.costObservations, 1)
  assert.equal(summary.changes.errorRatePoints, null)
})

test('zero traffic and missing baselines give unavailable rates', () => {
  const idle = { ...records[0], requests: 0, errors: 0, p95_ms: null, cost_usd: null }
  const { summary } = buildAnalytics([idle, { ...idle, date: '2026-10-08' }])
  assert.equal(summary.current.errorRate, null)
  assert.equal(summary.current.errors, 0)
  assert.equal(summary.current.costUsd, null)
  assert.equal(summary.changes.errorsPercent, null)
  assert.equal(summary.changes.latencyPercent, null)
  assert.equal(buildAnalytics([]), null)
})

test('a comparison needs an entire earlier period, including across months', () => {
  const rows = [{ date: '2026-09-29' }, { date: '2026-10-05' }]
  const range = { from: '2026-10-02', to: '2026-10-04' }
  assert.deepEqual(reportingPeriods(rows, range).previousPeriod, { from: '2026-09-29', to: '2026-10-01' })
  assert.equal(reportingPeriods(rows, { ...range, to: '2026-10-05' }).previousPeriod, null)
})

test('a single missing service day stays empty instead of shifting the dates', () => {
  const day = { from: '2026-10-19', to: '2026-10-19' }
  const result = buildAnalytics(records, 'web-gateway', reportingPeriods(records, day))
  assert.deepEqual(result.period, day)
  assert.equal(result.daily.length, 1)
  assert.equal(result.summary.expectedObservations, 1)
  assert.equal(result.summary.current.errors, null)
  assert.equal(result.summary.changes.errorRatePoints, null)
  assert.deepEqual(result.insights, [])
})

test('daily coverage distinguishes a missing record from a missing latency reading', () => {
  const { daily } = buildAnalytics(records, null, reportingPeriods(records, { days: '30' }))
  assert.deepEqual(daily.filter(day => day.observations < day.expectedObservations)
    .map(day => day.date), ['2026-10-19'])
  assert.deepEqual(daily.filter(day => day.latencyObservations < day.observations)
    .map(day => day.date), ['2026-10-05', '2026-10-15'])
  assert.equal(daily[18].observations, 7)
  assert.equal(daily[18].expectedObservations, 8)
  assert.ok(daily[18].errors > 0)
})
