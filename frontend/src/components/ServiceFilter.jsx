import { ChevronDown, Layers } from 'lucide-react'

export default function ServiceFilter({ services, value, onChange }) {
  return (
    <label className="relative flex items-center sm:w-56">
      <span className="sr-only">Filter by service</span>
      <Layers aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 text-accent" />
      <select
        value={value}
        onChange={event => onChange(event.target.value)}
        disabled={!services.length}
        className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-control bg-panel px-10 text-sm font-medium shadow-xs hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60"
      >
        <option value="">All services</option>
        {services.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={17} className="pointer-events-none absolute right-3 text-muted" />
    </label>
  )
}
