import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export default function Change({ value, points }) {
  if (value == null) return <span>Change unavailable</span>
  if (value === 0) return <span>Unchanged</span>

  const rising = value > 0
  const Arrow = rising ? ArrowUpRight : ArrowDownRight
  const color = rising
    ? 'bg-orange-100 text-orange-900 dark:bg-[#44241c] dark:text-[#ffab8d]'
    : 'bg-lime-100 text-lime-900 dark:bg-[#26331b] dark:text-[#c3f588]'
  const amount = Math.abs(value)
  const minimum = points ? 0.01 : 0.1
  const label = amount < minimum ? `<${minimum}` : amount.toFixed(points ? 2 : 1)

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold ${color}`}>
      <Arrow aria-hidden="true" size={15} strokeWidth={2.5} />
      <span className="sr-only">{rising ? 'Up' : 'Down'} </span>
      {label}{points ? <abbr className="no-underline" title="percentage points">pp</abbr> : '%'}
    </span>
  )
}
