import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, projects, type Category, type Mark, type MarkIcon, type Project } from '../data/projects'
import { clamp, createRibbon, easeOut, LANDED, mix, span, type Ribbon } from '../ribbon'
import '../styles/work-stage.css'

type Filter = 'All' | Category

const pad = (n: number) => String(n).padStart(2, '0')
/** When the ribbon can show. Keep in step with the media query in work-stage.css. */
const RIBBON_QUERY = '(prefers-reduced-motion: no-preference) and (min-height: 480px)'
const IMAGES = projects.map(p => p.image)

/**
 * Scrolling through this section sends the projects along a 3D ribbon and into a grid.
 * The grid is ordinary HTML: the canvas draws each card onto its button's `.slot__thumb`.
 * Without WebGL2, JavaScript or motion, or on a very short screen, the same grid shows plain images instead.
 */
export function Work() {
  const [filter, setFilter] = useState<Filter>('All')
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [flat, setFlat] = useState(false) // no WebGL2: just the grid
  const [allowed, setAllowed] = useState(false) // see RIBBON_QUERY
  const section = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const line1 = useRef<HTMLSpanElement>(null)
  const line2 = useRef<HTMLSpanElement>(null)
  const pill = useRef<HTMLDivElement>(null)
  const ribbon = useRef<Ribbon | null>(null)

  const counts = useMemo(() => {
    const c = { All: projects.length } as Record<Filter, number>
    for (const cat of CATEGORIES) c[cat] = projects.filter(p => p.categories.includes(cat)).length
    return c
  }, [])
  const matches = (p: Project) => filter === 'All' || p.categories.includes(filter)

  useEffect(() => {
    const query = matchMedia(RIBBON_QUERY)
    const update = () => setAllowed(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!allowed || flat || !section.current || !canvas.current || !list.current) return
    if (getComputedStyle(canvas.current).display === 'none') return // an older browser that skips the media query
    const stage = section.current
    const buttons = Array.from(list.current.querySelectorAll<HTMLElement>('.slot'))
    ribbon.current = createRibbon(canvas.current, {
      images: IMAGES,
      track: stage,
      slots: buttons.map(b => b.querySelector<HTMLElement>('.slot__thumb')!),
      onProgress(p) {
        // The two halves of the heading cross the screen in opposite directions.
        const x = mix(-18, 100, span(p, 0, 0.6))
        const y = 10 * (1 - easeOut(span(p, 0, 0.08)))
        line1.current!.style.transform = `translate3d(${x}vw, ${y}vh, 0)`
        line2.current!.style.transform = `translate3d(${-x}vw, ${y}vh, 0)`
        stage.style.setProperty('--caption', String(1 - span(p, 0.03, 0.08)))
        stage.toggleAttribute('data-landed', p >= LANDED - 0.02)
      },
      onLand: (i, landed) => buttons[i].toggleAttribute('data-landed', landed),
      onHover(i, px, py) {
        const el = pill.current!
        el.toggleAttribute('data-shown', i !== null)
        if (i === null) return
        el.textContent = projects[i].name
        el.style.transform = `translate(${Math.min(px + 14, stage.clientWidth - el.offsetWidth - 8)}px, ${py + 16}px)`
      },
      onOpen: setOpenIndex,
      onLost: () => setFlat(true),
    })
    if (!ribbon.current) setFlat(true)
    return () => {
      ribbon.current?.destroy()
      ribbon.current = null
    }
  }, [flat, allowed])

  useEffect(() => {
    ribbon.current?.setActive(projects.map(matches))
  }, [filter, flat, allowed])

  /** Scrolls to where every project is in the grid. */
  const showAll = (behavior: ScrollBehavior) => {
    const el = section.current
    if (!el || !ribbon.current) return
    const stage = el.firstElementChild as HTMLElement
    const top = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top)
    scrollTo({ top: top + (el.offsetHeight - stage.offsetHeight) * clamp(LANDED + 0.03), behavior })
  }

  return (
    <section ref={section} className={`work-stage${flat ? ' is-flat' : ''}`} id="work" aria-labelledby="work-title">
      <div className="work-stage__view">
        <h2 id="work-title" className="work-stage__title">
          <span ref={line1}>Work I’ve</span> <span ref={line2}>shipped</span>
        </h2>
        <p className="work-stage__caption" aria-hidden="true">
          {projects.length} projects, from government platforms to consumer apps
        </p>
        <canvas ref={canvas} className="ribbon" aria-hidden="true" />

        <div className="shelf">
          <ul ref={list} className="shelf__grid">
            {projects.map((p, i) => (
              <li key={p.name}>
                <button
                  type="button"
                  className={`slot${matches(p) ? '' : ' is-dimmed'}`}
                  onClick={() => setOpenIndex(i)}
                  onFocus={e => {
                    // Reached with the keyboard before the cards have landed.
                    if (!e.currentTarget.hasAttribute('data-landed')) showAll('instant')
                  }}
                >
                  <span className="slot__thumb">
                    <img src={p.image} alt="" loading="lazy" />
                  </span>
                  <span className="slot__name">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="work-stage__bar">
          <p className="work-stage__about">
            Apps, websites and business software I’ve worked on, from national government platforms to consumer
            products used by 100K+ people.
          </p>
          <ul className="work-index" aria-label="Filter projects">
            {(['All', ...CATEGORIES] as Filter[]).map(f => (
              <li key={f}>
                <button
                  type="button"
                  className={`work-index__item${filter === f ? ' is-active' : ''}`}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f}
                  <span className="work-index__count">{counts[f]}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="work-stage__skip" onClick={() => showAll('smooth')}>
            See all projects <span aria-hidden="true">↓</span>
          </button>
        </div>
        <div ref={pill} className="work-stage__pill" aria-hidden="true" />
      </div>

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

/** The logo, wordmark or icon badge shown beside the project name in the dialog. */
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
            <div className="project-dialog__title">
              <span className="project-dialog__mark" aria-hidden="true">
                <ProjectMark mark={project.mark} />
              </span>
              <h3 id={`project-dialog-title-${i}`}>{project.name}</h3>
            </div>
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
