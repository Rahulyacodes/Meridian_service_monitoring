const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})

export function formatDate(date) {
  return dateFormat.format(new Date(date))
}

export function formatPeriod({ from, to }) {
  return dateFormat.formatRange(new Date(from), new Date(to))
}

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const usdFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatCost(value) {
  return Number.isFinite(value) ? usdFormat.format(value) : '—'
}

export function formatNumber(value) {
  return Number.isFinite(value) ? numberFormat.format(value) : '—'
}

export function formatRate(value) {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : '—'
}

export function formatLatency(value) {
  return Number.isFinite(value) ? `${formatNumber(value)} ms` : '—'
}
