import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import usage from '../data/service-usage.json' with { type: 'json' }
import { createApp } from './app.js'
import { cleanUsage } from './data.js'

async function startApi(t, rows = usage) {
  const server = createApp(cleanUsage(rows)).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  return `http://127.0.0.1:${server.address().port}/api`
}

test('the service list contains eight unique, sorted names', async t => {
  const api = await startApi(t)
  const response = await fetch(`${api}/services`)
  assert.equal(response.status, 200)
  const { services } = await response.json()
  assert.deepEqual(services, [
    'auth-api', 'ledger', 'media-resize', 'notifications',
    'payments-api', 'reports', 'search', 'web-gateway',
  ])
})

test('the dashboard returns all services by default and filters to search on request', async t => {
  const api = await startApi(t)
  const all = await fetch(`${api}/dashboard`).then(response => response.json())
  assert.equal(all.service, null)
  assert.equal(all.services.length, 8)
  assert.equal(all.summary.current.errors, 62655)
  assert.equal(all.dataQuality.duplicatesRemoved, 1)
  assert.deepEqual(all.insights.map(item => item.service), ['search'])
  assert.equal(all.insights[0].priority, 'high')
  assert.equal(Math.round(all.insights[0].errorShare), 67)

  const search = await fetch(`${api}/dashboard?service=search`).then(response => response.json())
  assert.equal(search.service, 'search')
  assert.deepEqual(search.services.map(row => row.service), ['search'])
  assert.equal(search.summary.current.errors, 42156)
  assert.equal(search.summary.previous.errors, 13495)
  assert.equal(search.daily.length, 7)
  assert.equal(search.daily.at(-1).errors, 9911)
  assert.deepEqual(search.dataQuality, all.dataQuality)
  assert.equal(search.insights[0].errorShare, null)

  const auth = await fetch(`${api}/dashboard?service=auth-api`).then(response => response.json())
  assert.deepEqual(auth.insights, [])
})

test('an invalid, empty or repeated service filter returns a JSON error', async t => {
  const api = await startApi(t)
  for (const query of ['service=unknown', 'service=', 'service=search&service=ledger']) {
    const response = await fetch(`${api}/dashboard?${query}`)
    assert.equal(response.status, 400)
    assert.ok((await response.json()).error)
  }
})

test('an empty dataset returns an empty dashboard', async t => {
  const api = await startApi(t, [])
  const response = await fetch(`${api}/dashboard`)
  assert.equal(response.status, 200)
  const dashboard = await response.json()
  assert.equal(dashboard.summary, null)
  assert.deepEqual(dashboard.daily, [])
  assert.deepEqual(dashboard.services, [])
  assert.deepEqual(dashboard.insights, [])
})

test('date presets update charts, service totals, comparison windows and alerts together', async t => {
  const api = await startApi(t)
  const url = api + '/dashboard?service=search&days='
  const fortnight = await fetch(url + '14').then(response => response.json())
  assert.deepEqual(fortnight.period, { from: '2026-10-17', to: '2026-10-30' })
  assert.deepEqual(fortnight.previousPeriod, { from: '2026-10-03', to: '2026-10-16' })
  assert.equal(fortnight.daily.length, 14)
  assert.equal(fortnight.summary.current.errors, 55651)
  assert.equal(fortnight.services[0].previous.errors, 19322)
  assert.equal(fortnight.insights[0].priority, 'high')

  const full = await fetch(url + '30').then(response => response.json())
  assert.deepEqual(full.available, { from: '2026-10-01', to: '2026-10-30' })
  assert.deepEqual(full.period, full.available)
  assert.equal(full.daily.length, 30)
  assert.equal(full.summary.current.errors, 79002)
  assert.equal(full.previousPeriod, null)
  assert.equal(full.summary.changes.errorsPercent, null)
  assert.deepEqual(full.insights, [])
})

test('custom dates include both endpoints and preserve the service filter', async t => {
  const api = await startApi(t)
  const response = await fetch(api + '/dashboard?from=2026-10-12&to=2026-10-14&service=search')
  const result = await response.json()
  assert.deepEqual(result.daily.map(day => day.date), ['2026-10-12', '2026-10-13', '2026-10-14'])
  assert.deepEqual(result.previousPeriod, { from: '2026-10-09', to: '2026-10-11' })
  assert.equal(result.summary.current.errors, 4645)
  assert.equal(result.services[0].previous.errors, 3324)
  assert.deepEqual(result.insights, [])
})

test('rejects invalid, incomplete, reversed, out-of-bounds and ambiguous date filters', async t => {
  const api = await startApi(t)
  for (const query of [
    'days=0', 'days=7&days=14', 'from=2026-10-01', 'to=2026-10-15',
    'from=2026-10-05&to=2026-10-01', 'from=2026-10-01&to=2026-10-31',
    'from=2026-09-30&to=2026-10-01', 'from=2026-10-00&to=2026-10-10',
    'from=2026-10-01&to=2026-10-11&days=7', 'from=2026-10-02&from=2026-10-01&to=2026-10-15',
  ]) {
    const response = await fetch(api + '/dashboard?' + query)
    assert.equal(response.status, 400, query)
  }
})
