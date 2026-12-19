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
  const [theme, setTheme] = useState<Theme>(() => storedTheme() ?? systemTheme())
  const [userPicked, setUserPicked] = useState(() => storedTheme() !== null)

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
