import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CATEGORIES, projects, type Category, type Mark, type MarkIcon, type Project } from '../data/projects'
import '../styles/work-stage.css'
import { CodzenIcon, CodzenLogo } from './CodzenLogo'

type Filter = 'All' | Category

/**
 * Bubble positions around the centre preview, as % of the square stage:
 * cx/cy = centre point, d = diameter. 14 slots evenly spaced on a ring, alternating
 * large/outer and small/inner, so no two circles overlap and none touch the centre circle (which is 40% wide at 50/50).
 */
const SLOTS: { cx: number; cy: number; d: number }[] = [
  { cx: 50, cy: 8.5, d: 17 },
  { cx: 65.8, cy: 17.1, d: 15 },
  { cx: 82.4, cy: 24.1, d: 17 },
  { cx: 85.6, cy: 41.9, d: 15 },
  { cx: 90.5, cy: 59.2, d: 17 },
  { cx: 78.5, cy: 72.8, d: 15 },
  { cx: 68, cy: 87.4, d: 17 },
  { cx: 50, cy: 86.5, d: 15 },
  { cx: 32, cy: 87.4, d: 17 },
  { cx: 21.5, cy: 72.8, d: 15 },
  { cx: 9.5, cy: 59.2, d: 17 },
  { cx: 14.4, cy: 41.9, d: 15 },
  { cx: 17.6, cy: 24.1, d: 17 },
  { cx: 34.2, cy: 17.1, d: 15 },
]

const pad = (n: number) => String(n).padStart(2, '0')

export function Work() {
  const [filter, setFilter] = useState<Filter>('All')
  // null until the visitor hovers a project: the centre shows the Codzen mark first.
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const matches = (p: Project) => filter === 'All' || p.categories.includes(filter)

  const counts = useMemo(() => {
    const c = { All: projects.length } as Record<Filter, number>
    for (const cat of CATEGORIES) c[cat] = projects.filter(p => p.categories.includes(cat)).length
    return c
  }, [])

  const chooseFilter = (f: Filter) => {
    setFilter(f)
    // Keep the preview on a project that is still visible.
    if (activeIndex === null) return
    const current = projects[activeIndex]
    if (f !== 'All' && !current.categories.includes(f)) {
      const first = projects.findIndex(p => p.categories.includes(f))
      if (first >= 0) setActiveIndex(first)
    }
  }

  const active = activeIndex === null ? null : projects[activeIndex]

  return (
    <section className="work-stage" id="work" aria-labelledby="work-title">
      <div className="work-stage__inner wrap">
        <div className="work-stage__side">
          <div>
            <p className="eyebrow work-stage__eyebrow">(Portfolio · {pad(projects.length)} projects)</p>
            <h2 id="work-title" className="work-stage__title">Work I’ve shipped</h2>
          </div>

          <div>
            <p className="work-stage__label"><span className="sq" aria-hidden="true" />Index</p>
            <ul className="work-index" aria-label="Filter projects">
              {(['All', ...CATEGORIES] as Filter[]).map(f => (
                <li key={f}>
                  <button
                    type="button"
                    className={`work-index__item${filter === f ? ' is-active' : ''}`}
                    aria-pressed={filter === f}
                    onClick={() => chooseFilter(f)}
                  >
                    <span className="sq" aria-hidden="true" />
                    {f}
                    <span className="work-index__count">[{pad(counts[f])}]</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <p className="work-stage__about">
            Apps, websites and business software I’ve worked on, from national government platforms to consumer
            products used by 100K+ people.
          </p>
        </div>

        <div className="work-stage__center">
          <div className="cluster">
            {active === null ? (
              <div className="cluster__hub cluster__hub--brand" role="img" aria-label="Codzen">
                <CodzenIcon className="codzen-icon" />
              </div>
            ) : (
              <button
                type="button"
                className="cluster__hub"
                onClick={() => setOpenIndex(activeIndex)}
                aria-label={`Open ${active.name}`}
              >
                {/* Keyed by project, so React swaps the element and the fade-in replays. */}
                <img key={active.name} src={active.image} alt="" />
              </button>
            )}

            {/* The ring turns slowly; each bubble counter-rotates to stay upright. */}
            <div className="cluster__orbit">
            {projects.map((p, i) => {
              const s = SLOTS[i % SLOTS.length]
              const on = matches(p)
              const style = {
                left: `${s.cx - s.d / 2}%`,
                top: `${s.cy - s.d / 2}%`,
                width: `${s.d}%`,
                '--float-delay': `${(i * 0.37) % 3}s`,
              } as CSSProperties
              return (
                <button
                  key={p.name}
                  type="button"
                  className={`bubble${i === activeIndex ? ' is-active' : ''}${on ? '' : ' is-dim'}`}
                  style={style}
                  tabIndex={on ? 0 : -1}
                  aria-hidden={!on}
                  aria-label={`${p.name}: open details`}
                  onMouseEnter={() => on && setActiveIndex(i)}
                  onFocus={() => on && setActiveIndex(i)}
                  onClick={() => {
                    if (!on) return
                    setActiveIndex(i)
                    setOpenIndex(i)
                  }}
                >
                  <BubbleMark mark={p.mark} />
                </button>
              )
            })}
            </div>
          </div>
          <p className="work-stage__hint">
            <span className="pointer">Hover to preview, click to open</span>
            <span className="touch">Tap a project to open it</span>
          </p>
        </div>

        <div className="work-stage__now" aria-live="polite">
          {active === null || activeIndex === null ? (
            <>
              <div className="now__thumb now__thumb--brand" aria-hidden="true">
                <CodzenLogo className="codzen-logo" />
              </div>
              <div>
                <p className="work-stage__label"><span className="sq" aria-hidden="true" />Currently at</p>
                <p className="now__name">Codzen</p>
                <p className="now__meta">Software Engineer III · hover a project to preview it</p>
              </div>
            </>
          ) : (
            <>
              <img className="now__thumb" src={active.image} alt="" />
              <div>
                <p className="work-stage__label"><span className="sq" aria-hidden="true" />Now showing</p>
                <p className="now__name">
                  <span className="now__num">[{pad(activeIndex + 1)}]</span> {active.name}
                </p>
                <p className="now__meta">{active.client ?? active.tags.join(' · ')}</p>
              </div>
            </>
          )}
        </div>
      </div>

      <span className="corner corner--bl" aria-hidden="true" />
      <span className="corner corner--br" aria-hidden="true" />

      <ProjectDialog index={openIndex} onClose={() => setOpenIndex(null)} />
    </section>
  )
}

const ICON_PATHS: Record<MarkIcon, string[]> = {
  ticket: ['M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z', 'M14 7.5v1.5M14 11.25v1.5M14 15v1.5'],
  bag: ['M6 8h12l-1.2 12H7.2z', 'M9 10V7a3 3 0 0 1 6 0v3'],
  dumbbell: ['M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11'],
  cap: ['M2 9.5 12 5l10 4.5L12 14z', 'M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5', 'M22 9.5V15'],
}

/** The logo, wordmark or icon badge shown inside a bubble. */
function BubbleMark({ mark }: { mark: Mark }) {
  if (mark.kind === 'logo') {
    return (
      <span className={`mark mark--logo mark--${mark.fit}`} style={{ background: mark.bg }}>
        <img src={mark.src} alt="" loading="lazy" />
      </span>
    )
  }
  if (mark.kind === 'wordmark') {
    return (
      <span className="mark mark--wordmark" style={{ background: mark.bg }}>
        {mark.parts.map(p => (
          <span key={p.text} style={{ color: p.color }}>
            {p.text}
          </span>
        ))}
      </span>
    )
  }
  return (
    <span className="mark mark--icon" style={{ background: mark.bg, color: mark.fg }}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {ICON_PATHS[mark.icon].map(d => (
          <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
    </span>
  )
}

/**
 * Every project's details stay in the page and only the open one is shown, so search
 * engines can read all of them without clicking.
 */
function ProjectDialog({ index, onClose }: { index: number | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (index !== null && !d.open) d.showModal()
    if (index === null && d.open) d.close()
  }, [index])

  return (
    <dialog
      ref={ref}
      className="project-dialog"
      onClose={onClose}
      onClick={e => {
        if (e.target === e.currentTarget) onClose() // click on backdrop
      }}
      aria-labelledby={index === null ? undefined : `project-dialog-title-${index}`}
    >
      {projects.map((project, i) => (
        <div key={project.name} className="project-dialog__body" hidden={i !== index}>
          <button type="button" className="project-dialog__close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <img className="project-dialog__img" src={project.image} alt={`${project.name} screens`} loading="lazy" />
          <div className="project-dialog__text">
            <p className="card__tags">
              [{pad(i + 1)}] {project.tags.join(' · ')}
              {project.year ? ` · ${project.year}` : ''}
            </p>
            <h3 id={`project-dialog-title-${i}`}>{project.name}</h3>
            {project.client && <p className="card__client">{project.client}</p>}
            <p className="muted">{project.summary}</p>
            {project.links && project.links.length > 0 && (
              <p className="card__links">
                {project.links.map(l => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener">
                    {l.label} ↗
                  </a>
                ))}
              </p>
            )}
          </div>
        </div>
      ))}
    </dialog>
  )
}
