import { useEffect, useState } from 'react'
import { profile, socials } from '../data/profile'

declare const __BUILD_YEAR__: number

export function Footer() {
  // The build year matches the prerendered HTML; then switch to the visitor's year.
  const [year, setYear] = useState(__BUILD_YEAR__)
  useEffect(() => setYear(new Date().getFullYear()), [])

  return (
    <footer className="footer wrap">
      <p className="muted">
        © {year} {profile.name}. Built in Dhaka.
      </p>
      <nav className="footer__links" aria-label="Social">
        {socials.map(s => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener">
            {s.label}
          </a>
        ))}
      </nav>
    </footer>
  )
}
