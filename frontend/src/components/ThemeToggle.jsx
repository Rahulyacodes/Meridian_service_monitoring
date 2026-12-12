import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  const Icon = dark ? Sun : Moon

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !dark)
    setDark(!dark)
    try {
      localStorage.setItem('beacon-theme', dark ? 'light' : 'dark')
    } catch {
      // Private browsing can block storage. The switch still works for this visit.
    }
  }

  return (
    <button
      type="button" title={label} aria-label={label} onClick={toggleTheme}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-canvas text-body transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Icon aria-hidden="true" size={19} />
    </button>
  )
}
