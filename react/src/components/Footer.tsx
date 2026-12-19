import { profile, socials } from '../data/profile'

export function Footer() {
  return (
    <footer className="footer wrap">
      <p className="muted">
        © {new Date().getFullYear()} {profile.name}. Built in Dhaka.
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
