import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export default function Change({ value, points }) {
  if (value == null) return <span>Change unavailable</span>
  if (value === 0) return <span>Unchanged</span>

  const rising = value > 0
  const Arrow = rising ? ArrowUpRight : ArrowDownRight
  const color = rising
    ? 'bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'
    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
  const amount = Math.abs(value)
  const minimum = points ? 0.01 : 0.1
  const label = amount < minimum ? `<${minimum}` : amount.toFixed(points ? 2 : 1)

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 font-semibold ${color}`}>
      <Arrow aria-hidden="true" size={15} strokeWidth={2.5} />
      <span className="sr-only">{rising ? 'Up' : 'Down'} </span>
      {label}{points ? <abbr className="no-underline" title="percentage points">pp</abbr> : '%'}
    </span>
  )
}
