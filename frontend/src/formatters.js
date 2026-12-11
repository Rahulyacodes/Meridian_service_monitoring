const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})

export function formatDate(date) {
  return dateFormat.format(new Date(date))
}

export function formatPeriod({ from, to }) {
  return dateFormat.formatRange(new Date(from), new Date(to))
}
