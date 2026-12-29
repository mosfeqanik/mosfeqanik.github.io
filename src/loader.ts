/**
 * Page-load intro. The rings of the logo fill up as the fonts and hero images really load.
 * At 100% the dart hits the centre, and the cover fades to show the page.
 *
 * The markup is in index.html and the styles in styles/loader.css. The cover only shows
 * while <html> has `is-loading`, which index.html sets unless the visitor prefers reduced
 * motion. If this script never runs, a CSS animation removes the cover instead.
 */

const MIN_FILL = 900 // ms: shortest time for the rings to fill, so a cached page doesn't flash
const HOLD = 800 // ms: the dart lands (0.35s) and the finished logo stays for a moment
const MAX_WAIT = 4000 // ms: stop waiting for slow files
const FADE = 450 // ms: keep in step with loader.css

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
  // One frame later, so the dev server has rendered the page as well.
  requestAnimationFrame(() => {
    const cover = document.getElementById('loader')
    if (cover && root().classList.contains('is-loading')) fill(cover)
    else finish(cover)
  })
}

function finish(cover: HTMLElement | null) {
  root().classList.remove('is-loading')
  cover?.remove()
}

function fill(cover: HTMLElement) {
  const count = cover.querySelector<HTMLElement>('.loader__count')!

  const images = Array.from(document.querySelectorAll<HTMLImageElement>('.hero .fan__card img')).filter(
    img => img.offsetParent, // phones show three
  )
  const files: Promise<unknown>[] = [document.fonts.ready, ...images.map(img => img.decode())]
  let loaded = 0
  const ready = () => void loaded++
  files.forEach(file => file.then(ready, ready))

  const start = performance.now()
  let last = start
  let shown = 0
  const tick = (now: number) => {
    const target = now - start > MAX_WAIT ? 1 : loaded / files.length
    shown = Math.min(target, shown + Math.max(0, now - last) / MIN_FILL)
    last = now
    count.textContent = `${Math.round(shown * 100)}%`
    cover.style.setProperty('--progress', String(shown))
    if (shown < 1) return void requestAnimationFrame(tick)
    cover.classList.add('is-full')
    setTimeout(leave, HOLD)
  }
  requestAnimationFrame(tick)

  const leave = () => {
    cover.classList.add('is-leaving')
    window.dispatchEvent(new Event(DONE))
    setTimeout(() => finish(cover), FADE)
  }
}
