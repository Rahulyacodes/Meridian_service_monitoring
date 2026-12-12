import { reveal } from '../reveal.js'
import { useId, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Pie, PieChart } from 'recharts'
import { formatNumber } from '../formatters.js'

const palette = ['var(--color-rate)', 'var(--color-latency)', 'var(--color-failures)', 'var(--color-other)']
const percent = (amount, total) => `${(100 * amount / total).toFixed(1)}%`

export default function FailureShare({ services, totals }) {
  const hatch = useId()
  const [active, setActive] = useState(0)
  if (!totals.errors) {
    return (
      <section ref={reveal} className="panel p-5">
        <h2 className="chart-title">Failure share</h2>
        <p className="mt-2 text-sm text-muted">No failures recorded for this period.</p>
      </section>
    )
  }

  const ranked = services
    .map(({ service, current }) => ({ name: service, errors: current.errors, requests: current.requests }))
    .sort((a, b) => b.errors - a.errors)

  // Keep the ring readable while preserving the full totals for both measures.
  const groups = ranked.slice(0, 3)
  if (ranked.length > 3) {
    const rest = ranked.slice(3)
    groups.push({
      name: `Other (${rest.length})`,
      errors: rest.reduce((sum, row) => sum + row.errors, 0),
      requests: rest.reduce((sum, row) => sum + row.requests, 0),
    })
  }
  const selected = groups[active]

  return (
    <section ref={reveal} className="panel flex flex-col justify-between gap-3 p-4 sm:p-5 xl:px-6" aria-label="Failure share">
      <div>
        <h2 className="chart-title">Failure share</h2>
        <p className="mt-1 text-[13px] text-muted">
          {formatNumber(totals.errors)} failed requests across {services.length} services
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6 lg:gap-x-3 xl:gap-x-5">
        <div className="relative size-40 shrink-0 xl:size-44">
          <PieChart responsive width="100%" height="100%" accessibilityLayer={false}>
            <defs>
              <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                <rect width="5" height="5" fill="var(--color-other)" />
                <rect width="1.5" height="5" fill="var(--color-panel)" opacity="0.7" />
              </pattern>
            </defs>
            <Pie
              data={groups.map((group, index) => ({
                ...group, fill: index === 3 ? `url(#${hatch})` : palette[index],
              }))}
              dataKey="errors" nameKey="name" startAngle={90} endAngle={-270}
              innerRadius="71%" outerRadius="100%" paddingAngle={2} cornerRadius={4}
              stroke="none" isAnimationActive={false} className="cursor-pointer"
              onMouseEnter={(_, index) => setActive(index)}
              onClick={(_, index) => setActive(index)}
            />
          </PieChart>
          <div key={selected.name} aria-hidden="true" className="ring-label pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <b className="text-2xl font-[550] tracking-[-0.04em]">{formatNumber(selected.errors)}</b>
            <span className="text-xs text-muted">{selected.name}</span>
          </div>
        </div>
        <div role="group" aria-label="Inspect failure share" className="min-w-40 flex-1 space-y-1">
          {groups.map(({ name, errors }, index) => (
            <button
              key={name} aria-pressed={index === active}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-body hover:bg-inset aria-pressed:bg-inset aria-pressed:text-ink"
              onClick={() => setActive(index)}
            >
              <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: palette[index] }} />
              {name}
              <span className="ml-auto font-medium tabular-nums">{percent(errors, totals.errors)}</span>
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[13px] text-muted">
        <span className="sr-only">{selected.name}, {formatNumber(selected.errors)} failures.</span>
        <span><b className="font-semibold text-ink">{percent(selected.requests, totals.requests)}</b> of traffic</span>
        <ArrowRight aria-hidden="true" size={15} />
        <span><b className="font-semibold text-ink">{percent(selected.errors, totals.errors)}</b> of failures</span>
      </p>
    </section>
  )
}
