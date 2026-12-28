import type { CSSProperties } from 'react'
import { profile, stats } from '../data/profile'

const screen = (file: string) => `${import.meta.env.BASE_URL}images/hero/${file}`

/**
 * Phone screens fanned out to the right of the headline, left to right.
 * x/y = offset from the fan's centre (px), r = tilt, w = card width (px).
 * Screens are straightened crops of the project posters (public/images/hero/).
 */
const FAN = [
  { src: screen('event-discover.jpg'), name: 'Events', tag: 'Events', x: -202, y: 52, r: -14, w: 130 },
  { src: screen('food.jpg'), name: 'Food app', tag: 'Commerce', x: -114, y: 18, r: -7, w: 150 },
  { src: screen('togumogu.jpg'), name: 'ToguMogu', tag: 'Health · Commerce', x: 0, y: -4, r: 0, w: 178 },
  { src: screen('bhumipedia.jpg'), name: 'Bhumipedia', tag: 'Government', x: 114, y: 18, r: 7, w: 150 },
  { src: screen('event-detail.jpg'), name: 'Tickets', tag: 'Real-time', x: 202, y: 52, r: 14, w: 130 },
]

export function Hero() {
  return (
    <section className="hero wrap">
      <div className="hero__top">
        <div>
          <div className="hero__id reveal">
            <img src={profile.avatar} alt={profile.name} width={56} height={56} />
            <div>
              <p className="hero__name">{profile.name}</p>
              <p className="muted">{profile.role}</p>
            </div>
          </div>

          <h1 className="hero__title reveal">
            Senior Software Engineer building <span className="accent">fast, reliable</span> solutions used by 100K+ people.
          </h1>
        </div>

        <a className="fan reveal" href="#work" aria-label="See the work I’ve shipped">
          {FAN.map((c, i) => (
            <figure
              key={c.name}
              className={`fan__card fan__card--${c.x < 0 ? "left" : c.x > 0 ? "right" : "center"}`}
              style={
                {
                  '--x': `${c.x}px`,
                  '--y': `${c.y}px`,
                  '--r': `${c.r}deg`,
                  '--w': `${c.w}px`,
                  '--z': 3 - Math.abs(i - 2),
                  '--delay': `${i * 0.6}s`,
                } as CSSProperties
              }
            >
              <img src={c.src} alt="" loading="eager" />
              <span className="fan__pill">{c.tag}</span>
              <figcaption className="fan__label">{c.name}</figcaption>
            </figure>
          ))}
        </a>
      </div>

      <div className="hero__foot reveal">
        <p className="hero__lead muted">{profile.lead}</p>
        <div className="btn-row">
          <a className="btn btn--primary" href="#work">
            View my work <span aria-hidden="true">↗</span>
          </a>
          <a className="btn" href="#contact">
            Get in touch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <dl className="stats reveal">
        {stats.map(s => (
          <div key={s.label}>
            <dt>{s.value}</dt>
            <dd>{s.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
