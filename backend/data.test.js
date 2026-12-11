import assert from 'node:assert/strict'
import test from 'node:test'
import usage from '../data/service-usage.json' with { type: 'json' }
import { cleanUsage } from './data.js'

const sample = {
  date: '2026-10-01', service: 'search', region: 'ap-south-1',
  requests: 100, errors: 3, p95_ms: 200, cost_usd: 12,
}

test('the supplied data has 239 usable rows and one missing gateway day', () => {
  const { records, quality } = cleanUsage(usage)
  assert.equal(records.length, 239)
  assert.equal(new Set(records.map(row => row.service)).size, 8)
  assert.deepEqual(quality, {
    invalidRows: 0,
    duplicatesRemoved: 1,
    conflictsExcluded: 1,
    missingLatency: 2,
    invalidCosts: 1,
    missingServiceDays: [
      { date: '2026-10-19', service: 'web-gateway', region: 'ap-south-1' },
    ],
  })
  const payments = records.filter(row => row.service === 'payments-api')
  assert.equal(payments.length, 30)
  assert.equal(payments.find(row => row.date === '2026-10-19').requests, 95398)
})

test('keeps request counts when metrics are missing and preserves the input', () => {
  const row = Object.freeze({ ...sample, cost_usd: -10, p95_ms: null })
  const { records } = cleanUsage([row])
  assert.deepEqual(records, [{ ...row, cost_usd: null }])
})

test('resolves case conflicts independently of row order and keeps regions distinct', () => {
  const conflict = { ...sample, service: 'Search', requests: 500 }
  const otherRegion = { ...sample, region: 'eu-west-1' }
  const { records, quality } = cleanUsage([conflict, sample, { ...sample }, otherRegion])
  assert.deepEqual(records, [sample, otherRegion])
  assert.equal(quality.duplicatesRemoved, 1)
  assert.equal(quality.conflictsExcluded, 1)
})

test('excludes ambiguous observations and rejects impossible counts and dates', () => {
  const { records, quality } = cleanUsage([
    sample,
    { ...sample, requests: 200 },
    { ...sample, errors: 101 },
    { ...sample, date: '2026-02-30' },
  ])
  assert.equal(records.length, 0)
  assert.equal(quality.invalidRows, 2)
  assert.equal(quality.conflictsExcluded, 2)
})
