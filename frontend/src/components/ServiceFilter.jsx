import { ChevronDown, Layers } from 'lucide-react'

export default function ServiceFilter({ services, value, onChange }) {
  return (
    <label className="relative flex items-center sm:w-56">
      <span className="sr-only">Filter by service</span>
      <Layers aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 text-indigo-600" />
      <select
        value={value}
        onChange={event => onChange(event.target.value)}
        disabled={!services.length}
        className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-slate-300 bg-white px-10 text-sm font-medium shadow-xs hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default disabled:opacity-60"
      >
        <option value="">All services</option>
        {services.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={17} className="pointer-events-none absolute right-3 text-slate-500" />
    </label>
  )
}
