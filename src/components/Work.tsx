import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, projects, type Category, type Mark, type MarkIcon, type Project } from '../data/projects'
import { createRibbon, type Ribbon } from '../ribbon'
import '../styles/work-stage.css'

type Filter = 'All' | Category

const pad = (n: number) => String(n).padStart(2, '0')
const IMAGES = projects.map(p => p.image)

export function Work() {
  const [filter, setFilter] = useState<Filter>('All')
  const [front, setFront] = useState(0) // the project in the middle of the ribbon
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  const [flat, setFlat] = useState(false) // no WebGL: show a plain scrolling row instead
  const canvas = useRef<HTMLCanvasElement>(null)
  const ribbon = useRef<Ribbon | null>(null)

  const counts = useMemo(() => {
    const c = { All: projects.length } as Record<Filter, number>
    for (const cat of CATEGORIES) c[cat] = projects.filter(p => p.categories.includes(cat)).length
    return c
  }, [])

  useEffect(() => {
    if (flat || !canvas.current) return
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) setPlaying(false)
    ribbon.current = createRibbon(canvas.current, {
      images: IMAGES,
      reducedMotion,
      onFront: setFront,
      onOpen: setOpenIndex,
      onLost: () => setFlat(true),
    })
    if (!ribbon.current) setFlat(true)
    return () => {
      ribbon.current?.destroy()
      ribbon.current = null
    }
  }, [flat])

  useEffect(() => {
    ribbon.current?.setPlaying(playing && openIndex === null)
  }, [playing, openIndex, flat])

  const matches = (p: Project, f: Filter = filter) => f === 'All' || p.categories.includes(f)

  const goTo = (index: number) => {
    setFront(index)
    ribbon.current?.goTo(index)
  }

  /** Moves to the next project in the chosen category. */
  const step = (direction: 1 | -1) => {
    const n = projects.length
    for (let i = 1; i <= n; i++) {
      const index = (front + direction * i + n * n) % n
      if (matches(projects[index])) return goTo(index)
    }
  }

  const chooseFilter = (f: Filter) => {
    setFilter(f)
    ribbon.current?.setActive(projects.map(p => matches(p, f)))
    if (f !== 'All') setPlaying(false) // or it would drift on to other categories
    if (!matches(projects[front], f)) goTo(projects.findIndex(p => matches(p, f)))
  }

  const current = projects[front]

  return (
    <section className="work-stage" id="work" aria-labelledby="work-title">
      <div className="work-stage__top wrap">
        <div>
          <p className="eyebrow work-stage__eyebrow">(Portfolio · {pad(projects.length)} projects)</p>
          <h2 id="work-title" className="work-stage__title">Work I’ve shipped</h2>
          <p className="work-stage__about">
            Apps, websites and business software I’ve worked on, from national government platforms to consumer
            products used by 100K+ people.
          </p>
        </div>
        <ul className="work-index" aria-label="Filter projects">
          {(['All', ...CATEGORIES] as Filter[]).map(f => (
            <li key={f}>
              <button
                type="button"
                className={`work-index__item${filter === f ? ' is-active' : ''}`}
                aria-pressed={filter === f}
                onClick={() => chooseFilter(f)}
              >
                {f}
                <span className="work-index__count">{counts[f]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {flat ? (
        <ul className="ribbon-flat">
          {projects.map((p, i) =>
            matches(p) ? (
              <li key={p.name}>
                <button type="button" onClick={() => setOpenIndex(i)} aria-label={`${p.name}: open details`}>
                  <img src={p.image} alt="" loading="lazy" />
                  {p.name}
                </button>
              </li>
            ) : null,
          )}
        </ul>
      ) : (
        <canvas ref={canvas} className="ribbon" role="img" aria-label="Screens of the projects listed below" />
      )}

      <div className="work-stage__bottom wrap" hidden={flat}>
        <div className="now">
          <span className="now__mark" aria-hidden="true">
            <ProjectMark key={current.name} mark={current.mark} />
          </span>
          <div className="now__text">
            <p className="now__name">{current.name}</p>
            <p className="now__meta">{current.client ?? current.tags.join(' · ')}</p>
          </div>
        </div>

        <div className="scrub">
          <input
            type="range"
            min={0}
            max={projects.length - 1}
            value={front}
            onChange={e => goTo(Number(e.target.value))}
            aria-label="Project"
            aria-valuetext={`${front + 1} of ${projects.length}: ${current.name}`}
          />
          <span className="scrub__count" aria-hidden="true">
            {pad(front + 1)} / {pad(projects.length)}
          </span>
        </div>

        <div className="work-stage__buttons">
          <button type="button" className="stage-btn" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause the ribbon' : 'Play the ribbon'}>
            <Glyph d={playing ? 'M9 6v12M15 6v12' : 'M8.5 5.5v13l10-6.5z'} />
          </button>
          <button type="button" className="stage-btn" onClick={() => step(-1)} aria-label="Previous project">
            <Glyph d="M14.5 6l-6 6 6 6" />
          </button>
          <button type="button" className="stage-btn" onClick={() => step(1)} aria-label="Next project">
            <Glyph d="M9.5 6l6 6-6 6" />
          </button>
          <button type="button" className="stage-btn stage-btn--text" onClick={() => setOpenIndex(front)} aria-label={`View details: ${current.name}`}>
            View details
          </button>
        </div>
      </div>

      <ProjectDialog index={openIndex} onClose={() => setOpenIndex(null)} />
    </section>
  )
}

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const ICON_PATHS: Record<MarkIcon, string[]> = {
  ticket: ['M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z', 'M14 7.5v1.5M14 11.25v1.5M14 15v1.5'],
  bag: ['M6 8h12l-1.2 12H7.2z', 'M9 10V7a3 3 0 0 1 6 0v3'],
  dumbbell: ['M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11'],
  cap: ['M2 9.5 12 5l10 4.5L12 14z', 'M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5', 'M22 9.5V15'],
}

/** The logo, wordmark or icon badge shown beside the project name. */
function ProjectMark({ mark }: { mark: Mark }) {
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
