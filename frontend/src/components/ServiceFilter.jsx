import { ChevronDown, Layers } from 'lucide-react'

export default function ServiceFilter({ services, value, onChange }) {
  return (
    <label className="relative flex min-w-0 items-center min-[370px]:flex-1 sm:w-52 sm:flex-none">
      <span className="sr-only">Filter by service</span>
      <Layers aria-hidden="true" size={17} className="pointer-events-none absolute left-3 text-muted" />
      <select
        value={value}
        onChange={event => onChange(event.target.value)}
        disabled={!services.length}
        className="h-11 w-full cursor-pointer appearance-none rounded-[10px] border border-control bg-panel pr-8 pl-9 text-[13px] sm:h-10 sm:px-10 sm:text-sm font-medium shadow-xs hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60"
      >
        <option value="">All services</option>
        {services.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={17} className="pointer-events-none absolute right-3 text-muted" />
    </label>
  )
}
