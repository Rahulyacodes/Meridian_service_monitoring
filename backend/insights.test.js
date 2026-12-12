import assert from 'node:assert/strict'
import test from 'node:test'
import { findInsights } from './insights.js'

function reportingWeek(service, changes) {
  const previous = {
    errorRate: 1, medianDailyP95Ms: 200, errors: 100,
    observations: 7, latencyObservations: 7,
  }
  return { service, previous, current: { ...previous, ...changes }, expectedObservationsPerWeek: 7 }
}

test('a 50% increase at the absolute threshold flags each metric independently', () => {
  const [incident] = findInsights([reportingWeek('checkout', { errorRate: 1.5 })])
  assert.equal(incident.errorRateUp, true)
  assert.equal(incident.latencyUp, false)
  assert.equal(incident.priority, 'medium')

  const [slow] = findInsights([reportingWeek('checkout', { medianDailyP95Ms: 300 })])
  assert.equal(slow.latencyUp, true)
  assert.equal(slow.errorRateUp, false)
})

test('small absolute or relative changes and stable weeks stay quiet', () => {
  const small = reportingWeek('small', { errorRate: 0.2, medianDailyP95Ms: 90 })
  small.previous.errorRate = 0.1
  small.previous.medianDailyP95Ms = 45
  const large = reportingWeek('large', { errorRate: 3, medianDailyP95Ms: 700 })
  large.previous.errorRate = 2.5
  large.previous.medianDailyP95Ms = 600
  assert.deepEqual(findInsights([small, large, reportingWeek('stable', {})]), [])
})

test('missing latency only suppresses latency alerts, and missing days suppress both', () => {
  const row = reportingWeek('reports', { errorRate: 2, medianDailyP95Ms: 400, latencyObservations: 6 })
  const [alert] = findInsights([row])
  assert.equal(alert.errorRateUp, true)
  assert.equal(alert.latencyUp, false)
  row.previous.observations = 6
  assert.deepEqual(findInsights([row]), [])
})

test('prioritizes combined problems, then the largest failure count', () => {
  const rows = [
    reportingWeek('a', { errorRate: 2, errors: 200 }),
    reportingWeek('b', { errorRate: 3, errors: 300 }),
    reportingWeek('c', { errorRate: 2, medianDailyP95Ms: 400, errors: 150 }),
  ]
  assert.deepEqual(findInsights(rows).map(alert => alert.service), ['c', 'b', 'a'])
})
