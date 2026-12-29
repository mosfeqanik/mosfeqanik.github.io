import { useEffect } from 'react'

/**
 * Pixel-dissolve cursor effect for titles: where the pointer moves over a
 * heading, its letters break up into pixel dust that drifts away, then the
 * letters fill back in.
 *
 * How it works:
 * - Each title gets a low-resolution mask canvas. Pointer moves add "holes"
 *   to it; each hole erases random pixel blocks within its radius and shrinks
 *   as it ages. The mask is applied to the heading with CSS `mask-image`.
 * - A single fixed, full-screen canvas draws the dust particles in the
 *   title's own text colour.
 *
 * Skipped on touch screens and when the visitor prefers reduced motion.
 */

const SELECTOR = 'h1, h2:not(.work-stage__title)' // that one moves by itself
const MASK_SCALE = 0.5 // mask canvas resolution relative to the element
const BLOCK = 2 // size of an erased block in mask pixels (so 4 CSS px)
const HOLE_LIFE = 750 // ms for a hole to heal
const PARTICLE_LIFE = 900 // ms

interface Hole {
  x: number // element-local CSS px
  y: number
  r: number
  born: number
}

interface Title {
  el: HTMLElement
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  holes: Hole[]
  color: string
  masked: boolean
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  born: number
  color: string
}

export function useDissolveTitles() {
  useEffect(() => {
    if (matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches) return

    const titles = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR)).map<Title>(el => {
      const canvas = document.createElement('canvas')
      return { el, canvas, ctx: canvas.getContext('2d')!, holes: [], color: '', masked: false }
    })
    if (titles.length === 0) return

    const dust = document.createElement('canvas')
    dust.setAttribute('aria-hidden', 'true')
    Object.assign(dust.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '60',
    })
    document.body.appendChild(dust)
    const dctx = dust.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const sizeDust = () => {
      dust.width = Math.round(innerWidth * dpr)
      dust.height = Math.round(innerHeight * dpr)
    }
    sizeDust()

    let particles: Particle[] = []
    let raf = 0
    let lastX = -1
    let lastY = -1

    const clearMask = (t: Title) => {
      t.el.style.removeProperty('mask-image')
      t.el.style.removeProperty('-webkit-mask-image')
      t.masked = false
    }

    const drawMask = (t: Title, now: number) => {
      const rect = t.el.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width * MASK_SCALE))
      const h = Math.max(1, Math.round(rect.height * MASK_SCALE))
      if (t.canvas.width !== w || t.canvas.height !== h) {
        t.canvas.width = w
        t.canvas.height = h
      }
      const { ctx } = t
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'destination-out'

      for (const hole of t.holes) {
        const age = (now - hole.born) / HOLE_LIFE
        const r = hole.r * (1 - age) * MASK_SCALE
        if (r <= 0) continue
        const cx = hole.x * MASK_SCALE
        const cy = hole.y * MASK_SCALE
        // Dense near the centre, sparse at the edge: a noisy, dusty hole.
        const count = Math.round(r * r * 0.9)
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2
          const d = r * Math.sqrt(Math.random()) * (0.4 + 0.6 * Math.random())
          ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), BLOCK, BLOCK)
        }
      }

      const url = `url(${t.canvas.toDataURL()})`
      const s = t.el.style
      s.setProperty('mask-image', url)
      s.setProperty('-webkit-mask-image', url)
      if (!t.masked) {
        s.setProperty('mask-size', '100% 100%')
        s.setProperty('-webkit-mask-size', '100% 100%')
        s.setProperty('mask-repeat', 'no-repeat')
        s.setProperty('-webkit-mask-repeat', 'no-repeat')
        t.masked = true
      }
    }

    const tick = () => {
      const now = performance.now()
      let busy = false

      for (const t of titles) {
        t.holes = t.holes.filter(h => now - h.born < HOLE_LIFE)
        if (t.holes.length) {
          drawMask(t, now)
          busy = true
        } else if (t.masked) {
          clearMask(t)
        }
      }

      particles = particles.filter(p => now - p.born < PARTICLE_LIFE)
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      dctx.clearRect(0, 0, innerWidth, innerHeight)
      for (const p of particles) {
        const life = 1 - (now - p.born) / PARTICLE_LIFE
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.96
        p.vy = p.vy * 0.96 - 0.02 // drift slightly upwards
        dctx.globalAlpha = life
        dctx.fillStyle = p.color
        dctx.fillRect(p.x, p.y, p.size, p.size)
      }
      dctx.globalAlpha = 1
      if (particles.length) busy = true

      raf = busy ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const now = performance.now()
      const moved = Math.hypot(e.clientX - lastX, e.clientY - lastY)
      lastX = e.clientX
      lastY = e.clientY
      if (moved < 3) return

      for (const t of titles) {
        const rect = t.el.getBoundingClientRect()
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) continue
        const fontSize = parseFloat(getComputedStyle(t.el).fontSize) || 32
        const r = Math.min(90, Math.max(18, fontSize * 0.55))
        t.color = getComputedStyle(t.el).color
        t.holes.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r, born: now })
        if (t.holes.length > 40) t.holes.shift()

        // Dust thrown off from the hole.
        const n = Math.min(28, Math.round(r * 0.5))
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2
          const d = r * Math.sqrt(Math.random())
          const speed = 0.4 + Math.random() * 1.6
          particles.push({
            x: e.clientX + Math.cos(a) * d,
            y: e.clientY + Math.sin(a) * d,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            size: Math.random() < 0.7 ? 2 : 3,
            born: now,
            color: t.color,
          })
        }
        if (particles.length > 900) particles.splice(0, particles.length - 900)
        wake()
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', sizeDust)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', sizeDust)
      cancelAnimationFrame(raf)
      titles.forEach(clearMask)
      dust.remove()
    }
  }, [])
}
