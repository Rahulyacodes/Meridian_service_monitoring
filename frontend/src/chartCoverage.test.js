import assert from 'node:assert/strict'
import test from 'node:test'
import { coverage, curveSpans, missingDates } from './chartCoverage.js'

const day = {
  expectedObservations: 8, observations: 8, latencyObservations: 7,
  errorRate: 0.5, errors: 20, p95Ms: 412, summaryP95Ms: 100,
}

test('missing latency only marks the affected metric, including in all services', () => {
  assert.equal(coverage(day, 'errors'), 'complete')
  assert.equal(coverage(day, 'errorRate'), 'complete')
  assert.equal(coverage(day, 'p95Ms'), 'partial')
  assert.equal(coverage(day, 'summaryP95Ms'), 'complete')
  assert.equal(coverage({ ...day, summaryP95Ms: null }, 'summaryP95Ms'), 'missing')
  assert.equal(coverage({ ...day, observations: 7 }, 'errors'), 'partial')
})

test('missing dates mark the affected metric without flagging partial or complete days', () => {
  const daily = [
    { ...day, date: '2026-10-18' },
    { ...day, date: '2026-10-19', p95Ms: null },
    { ...day, date: '2026-10-20' },
  ]
  assert.deepEqual(missingDates(daily, 'p95Ms'), ['2026-10-19'])
  assert.deepEqual(missingDates(daily, 'errors'), [])
})

test('dashes bridge missing and partial days without extending past the observed data', () => {
  const points = [null, 8, 8, null, null, 8, 8, 7, 8, null].map((observations, x) => ({
    x, y: observations, payload: { ...day, observations },
  }))
  assert.deepEqual(curveSpans(points, 'errors'), [
    { start: 1, end: 2, dashed: false },
    { start: 2, end: 5, dashed: true },
    { start: 5, end: 6, dashed: false },
    { start: 6, end: 8, dashed: true },
  ])
})
