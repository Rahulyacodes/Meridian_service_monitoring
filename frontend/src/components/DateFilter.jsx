import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Check, ChevronDown } from 'lucide-react'
import { formatPeriod } from '../formatters.js'

export default function DateFilter({ value, onChange, available, period }) {
  const [open, setOpen] = useState(false)
  const container = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!container.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current.focus()
  }

  function select(range) {
    onChange(range)
    close()
  }

  function applyCustom(event) {
    event.preventDefault()
    const { from, to } = event.currentTarget.elements
    if (from.value > to.value) {
      to.setCustomValidity('End date must be on or after the start date.')
      to.reportValidity()
      return
    }
    select({ from: from.value, to: to.value })
  }

  return (
    <div ref={container} className="relative min-w-0 min-[370px]:flex-1 sm:w-46 sm:flex-none" onKeyDown={event => {
      if (open && event.key === 'Escape') close()
    }}>
      <button
        ref={trigger} aria-expanded={open} disabled={!available}
        className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-[10px] border border-control bg-panel px-3 text-[13px] sm:h-10 sm:text-sm font-medium shadow-xs hover:border-muted focus-visible:outline-accent disabled:opacity-60"
        onClick={() => setOpen(!open)}
      >
        <CalendarDays aria-hidden="true" size={17} className="text-muted" />
        <span className="sr-only">Date range</span>
        {value.days ? `Last ${value.days} days` : 'Custom range'}
        <ChevronDown aria-hidden="true" size={17} className="ml-auto text-muted" />
      </button>
      {open && available && (
        <div className="date-menu absolute left-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-panel p-2 text-sm shadow-xl dark:shadow-black/60 sm:w-80 lg:right-0 lg:left-auto">
          {[7, 14, 30].map(days => (
            <button
              key={days} aria-pressed={value.days === days}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 font-medium hover:bg-canvas focus-visible:outline-accent aria-pressed:bg-accent/10 aria-pressed:text-accent"
              onClick={() => select({ days })}
            >
              Last {days} days
              {value.days === days && <Check aria-hidden="true" size={16} />}
            </button>
          ))}
          <form
            className="mt-2 border-t border-line px-2 pt-3 pb-2"
            onSubmit={applyCustom}
            onInput={event => event.currentTarget.elements.to.setCustomValidity('')}
          >
            <h2 className="font-semibold">Custom range</h2>
            <p className="mt-1 text-xs text-muted">Available {formatPeriod(available)}</p>
            {['from', 'to'].map(name => (
              <label key={name} className="mt-3 flex items-center gap-2 text-body">
                <span className="w-10">{name === 'from' ? 'From' : 'To'}</span>
                <input
                  required type="date" name={name} min={available.from} max={available.to}
                  defaultValue={period[name]}
                  className="min-w-0 flex-1 rounded-md border border-control px-2 py-2 text-ink focus-visible:outline-accent"
                />
              </label>
            ))}
            <div className="mt-4 flex justify-end gap-2 font-medium">
              <button type="button" onClick={close} className="cursor-pointer rounded-lg px-3 py-2 text-body hover:bg-canvas">Cancel</button>
              <button className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-panel hover:opacity-90">Apply range</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
