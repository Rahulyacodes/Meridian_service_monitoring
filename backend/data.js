import { isDeepStrictEqual } from 'node:util'

function hasValidCoreFields(row) {
  const { date, service, region, requests, errors } = row ?? {}
  const timestamp = Date.parse(date)
  return (
    Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date &&
    typeof service === 'string' && service.trim() !== '' &&
    typeof region === 'string' && region.trim() !== '' &&
    Number.isSafeInteger(requests) && requests >= 0 &&
    Number.isSafeInteger(errors) && errors >= 0 && errors <= requests
  )
}

function observationKey(row) {
  return JSON.stringify([row.date, row.service.trim().toLowerCase(), row.region.trim()])
}

function findMissingDays(rows, records) {
  if (rows.length === 0) return []

  // Each service and region pair is expected daily across the observed period.
  const dates = rows.map(row => row.date).sort()
  const pairs = new Map()
  for (const row of rows) {
    const service = row.service.trim().toLowerCase()
    const region = row.region.trim()
    pairs.set(JSON.stringify([service, region]), { service, region })
  }

  const observed = new Set(records.map(observationKey))
  const missing = []
  const day = new Date(dates[0])
  const end = new Date(dates.at(-1))
  while (day <= end) {
    const date = day.toISOString().slice(0, 10)
    for (const pair of pairs.values()) {
      const entry = { date, ...pair }
      if (!observed.has(observationKey(entry))) missing.push(entry)
    }
    day.setUTCDate(day.getUTCDate() + 1)
  }
  return missing
}

export function cleanUsage(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Expected an array of usage records')

  const valid = rows.filter(hasValidCoreFields)
  const records = []
  const quality = {
    invalidRows: rows.length - valid.length,
    duplicatesRemoved: 0,
    conflictsExcluded: 0,
    missingLatency: 0,
    invalidCosts: 0,
  }

  for (const group of Map.groupBy(valid, observationKey).values()) {
    const unique = []
    for (const row of group) {
      if (unique.some(other => isDeepStrictEqual(other, row))) quality.duplicatesRemoved++
      else unique.push(row)
    }

    // For conflicting spellings, prefer a single canonical lowercase label.
    // If the conflict is still ambiguous, exclude the entire group.
    const candidates = unique.length === 1
      ? unique
      : unique.filter(row => row.service === row.service.trim().toLowerCase())
    const selected = candidates.length === 1 ? candidates[0] : null
    quality.conflictsExcluded += unique.length - (selected ? 1 : 0)
    if (!selected) continue

    const record = {
      ...selected,
      service: selected.service.trim().toLowerCase(),
      region: selected.region.trim(),
    }
    if (!Number.isFinite(record.p95_ms) || record.p95_ms <= 0) {
      record.p95_ms = null
      quality.missingLatency++
    }
    if (!Number.isFinite(record.cost_usd) || record.cost_usd < 0) {
      record.cost_usd = null
      quality.invalidCosts++
    }
    records.push(record)
  }

  quality.missingServiceDays = findMissingDays(valid, records)
  return { records, quality }
}
