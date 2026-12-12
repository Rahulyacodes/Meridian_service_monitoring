export function shiftDate(date, days) {
  const day = new Date(date)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && shiftDate(value, 0) === value
}

// Use the whole file's dates so switching services never moves the window.
export function reportingPeriods(records, { days, from, to } = {}) {
  if (!records.length) return null
  const dates = records.map(row => row.date).sort()
  const available = { from: dates[0], to: dates.at(-1) }

  if (from === undefined && to === undefined) {
    days ??= '7'
    if (!['7', '14', '30'].includes(days)) return null
    to = available.to
    from = shiftDate(to, 1 - Number(days))
    if (from < available.from) from = available.from
  } else if (days !== undefined || !validDate(from) || !validDate(to) ||
    from > to || from < available.from || to > available.to) {
    return null
  }

  // Both endpoints count. Never compare against a shorter slice of history.
  const length = (Date.parse(to) - Date.parse(from)) / 86400000 + 1
  const previousStart = shiftDate(from, -length)
  return {
    available,
    period: { from, to },
    previousPeriod: previousStart < available.from ? null : { from: previousStart, to: shiftDate(from, -1) },
    length,
  }
}
