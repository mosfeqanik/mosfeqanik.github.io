import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function storedTheme(): Theme | null {
  try {
    const t = localStorage.getItem('theme')
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

/** Light/dark theme that follows the system until the visitor picks one. */
export function useTheme() {
  // Start from fixed values so the first render matches the prerendered HTML, then
  // read the real theme. Colours don't flash: index.html and the CSS set those.
  const [theme, setTheme] = useState<Theme>('light')
  const [userPicked, setUserPicked] = useState(false)

  useEffect(() => {
    const stored = storedTheme()
    setUserPicked(stored !== null)
    setTheme(stored ?? systemTheme())
  }, [])

  // Follow system changes while the visitor hasn't chosen.
  useEffect(() => {
    if (userPicked) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setTheme(systemTheme())
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [userPicked])

  useEffect(() => {
    if (userPicked) document.documentElement.setAttribute('data-theme', theme)
  }, [theme, userPicked])

  const toggle = useCallback(() => {
    setUserPicked(true)
    setTheme(prev => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('theme', next)
      } catch {
        /* storage unavailable: theme still changes for this visit */
      }
      return next
    })
  }, [])

  return { theme, toggle }
}
