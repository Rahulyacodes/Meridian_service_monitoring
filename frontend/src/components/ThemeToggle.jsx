import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !dark)
    setDark(!dark)
    try {
      localStorage.setItem('meridian-theme', dark ? 'light' : 'dark')
    } catch {
      // Private browsing can block storage. The switch still works for this visit.
    }
  }

  return (
    <button
      type="button" title={label} aria-label={label} onClick={toggleTheme}
      className="relative flex h-10 w-20 shrink-0 cursor-pointer items-center rounded-full border border-line bg-inset p-1 text-muted shadow-inner hover:border-control"
    >
      <span aria-hidden="true" className="absolute h-[30px] w-[35px] rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 motion-reduce:transition-none dark:translate-x-full" />
      <Sun aria-hidden="true" size={17} className="relative flex-1 text-black dark:text-muted" />
      <Moon aria-hidden="true" size={16} className="relative flex-1 dark:fill-black dark:text-black" />
    </button>
  )
}
