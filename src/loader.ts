/**
 * Page-load intro. A 0–100 counter follows the real loading of the fonts and hero
 * images, then the cover breaks up into pixels, like the cursor effect on the headings.
 *
 * The markup is in index.html and the styles in styles/loader.css. The cover only shows
 * while <html> has `is-loading`, which index.html sets unless the visitor prefers reduced
 * motion. If this script never runs, a CSS animation removes the cover instead.
 */

const MIN_COUNT = 900 // ms: shortest count, so it doesn't flash by on a fast connection
const MAX_WAIT = 4000 // ms: stop waiting for slow files
const DISSOLVE = 650 // ms

const DONE = 'loader:done'
const root = () => document.documentElement

/** Runs `fn` when the cover starts to clear, or straight away if there is none. Returns a cleanup. */
export function afterLoader(fn: () => void): () => void {
  if (!root().classList.contains('is-loading')) {
    fn()
    return () => {}
  }
  window.addEventListener(DONE, fn, { once: true })
  return () => window.removeEventListener(DONE, fn)
}

export function runLoader() {
  const cover = document.getElementById('loader')
  const count = cover?.querySelector<HTMLElement>('.loader__count')
  const bar = cover?.querySelector<HTMLElement>('.loader__bar')
  if (!cover || !count || !bar || !root().classList.contains('is-loading')) {
    root().classList.remove('is-loading')
    cover?.remove()
    return
  }

  let total = 1
  let loaded = 0
  const track = (p: Promise<unknown>) => {
    total++
    const settle = () => void loaded++
    p.then(settle, settle)
  }
  track(document.fonts.ready)
  // One frame later, so the dev server has rendered the page as well.
  requestAnimationFrame(() => {
    document.querySelectorAll<HTMLImageElement>('.hero img').forEach(img => track(img.decode()))
    loaded++
  })

  const start = performance.now()
  let shown = 0
  const tick = (now: number) => {
    const elapsed = now - start
    const real = elapsed > MAX_WAIT ? 1 : loaded / total
    const paced = 1 - (1 - Math.min(elapsed / MIN_COUNT, 1)) ** 2
    const target = Math.min(real, paced)
    shown = Math.max(shown, shown + (target - shown) * 0.25)
    if (target === 1 && shown > 0.995) shown = 1
    count.textContent = String(Math.round(shown * 100))
    bar.style.transform = `scaleX(${shown})`
    if (shown < 1) requestAnimationFrame(tick)
    else dissolve(cover)
  }
  requestAnimationFrame(tick)
}

/** Swaps the cover for a canvas of the same colour and clears it block by block, bottom first. */
function dissolve(cover: HTMLElement) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = innerWidth)
  const h = (canvas.height = innerHeight)
  const ctx = canvas.getContext('2d')
  const finish = () => {
    cover.remove()
    root().classList.remove('is-loading')
  }
  if (!ctx) {
    window.dispatchEvent(new Event(DONE))
    finish()
    return
  }
  ctx.fillStyle = getComputedStyle(cover).backgroundColor
  ctx.fillRect(0, 0, w, h)
  cover.prepend(canvas)
  cover.classList.add('is-leaving')
  window.dispatchEvent(new Event(DONE))

  const size = Math.max(20, Math.round(Math.max(w, h) / 44))
  const blocks: { x: number; y: number; at: number }[] = []
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) blocks.push({ x, y, at: (1 - y / h) * 0.55 + Math.random() * 0.45 })
  }
  blocks.sort((a, b) => a.at - b.at)

  const start = performance.now()
  let next = 0
  const tick = (now: number) => {
    const t = (now - start) / DISSOLVE
    while (next < blocks.length && blocks[next].at <= t) {
      ctx.clearRect(blocks[next].x, blocks[next].y, size, size)
      next++
    }
    if (next < blocks.length) requestAnimationFrame(tick)
    else finish()
  }
  requestAnimationFrame(tick)
}
