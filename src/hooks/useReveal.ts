import { useEffect } from 'react'
import { afterLoader } from '../loader'

/** Adds `is-visible` to every `.reveal` element as it scrolls into view, once the page-load intro clears. */
export function useReveal() {
  useEffect(() => {
    document.documentElement.classList.add('js')
    const items = document.querySelectorAll<HTMLElement>('.reveal')
    if (!('IntersectionObserver' in window)) {
      items.forEach(el => el.classList.add('is-visible'))
      return
    }
    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    const cancel = afterLoader(() => items.forEach(el => io.observe(el)))
    return () => {
      cancel()
      io.disconnect()
    }
  }, [])
}
