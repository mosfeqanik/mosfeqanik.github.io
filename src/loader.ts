/**
 * Page-load intro. Each phone screen of the hero is dealt onto a pile in the middle of
 * the page when it has really loaded. Then the cover clears and the pile fans out into
 * its place beside the headline.
 *
 * The markup is in index.html and the styles in styles/loader.css. The cover only shows
 * while <html> has `is-loading`, which index.html sets unless the visitor prefers reduced
 * motion. If this script never runs, a CSS animation removes the cover instead.
 */

const DEAL_GAP = 130 // ms: shortest time between two cards, so they never land all at once
const HOLD = 260 // ms: the full pile stays for a moment
const MAX_WAIT = 4000 // ms: stop waiting for slow files
const FLIGHT = 950 // ms: the pile to its place; keep in step with loader.css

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
    const fan = document.querySelector<HTMLElement>('.hero .fan')
    if (cover && fan && root().classList.contains('is-loading')) deal(cover, fan)
    else finish(cover)
  })
}

function finish(cover: HTMLElement | null) {
  root().classList.remove('is-loading')
  cover?.remove()
}

function deal(cover: HTMLElement, fan: HTMLElement) {
  const phone = cover.querySelector<HTMLElement>('.loader__phone')!
  const count = cover.querySelector<HTMLElement>('.loader__count')!
  const bar = cover.querySelector<HTMLElement>('.loader__bar')!

  // The pile is a copy of the hero's fan, so it ends up looking exactly like it.
  const pile = fan.cloneNode(true) as HTMLElement
  pile.className = 'fan loader__pile'
  pile.removeAttribute('href')
  cover.append(pile)
  const place = () => {
    // offsetLeft/Top leave out the fan's own fade-in movement, unlike getBoundingClientRect.
    let left = -scrollX
    let top = -scrollY
    for (let el: HTMLElement | null = fan; el; el = el.offsetParent as HTMLElement | null) {
      left += el.offsetLeft
      top += el.offsetTop
    }
    pile.style.left = `${left}px`
    pile.style.top = `${top}px`
    pile.style.width = `${fan.offsetWidth}px`
    const box = phone.getBoundingClientRect()
    const front = pile.querySelector<HTMLElement>('.fan__card--center')!
    const x = box.left + box.width / 2 - (left + fan.offsetWidth / 2)
    const y = box.top + box.height / 2 - (top + fan.offsetHeight / 2)
    pile.style.transform = `translate(${x}px, ${y}px) scale(${box.height / front.offsetHeight})`
    return top < innerHeight && top + fan.offsetHeight > 0
  }
  place()

  const cards = Array.from(pile.querySelectorAll<HTMLElement>('.fan__card')).filter(
    card => getComputedStyle(card).display !== 'none', // phones show three
  )
  const waiting: HTMLElement[] = []
  let settled = 0
  for (const card of cards) {
    const ready = () => void waiting.push(card)
    card.querySelector('img')!.decode().then(ready, ready)
  }
  const fontsReady = () => void settled++
  document.fonts.ready.then(fontsReady, fontsReady)

  const start = performance.now()
  let lastDeal = -Infinity
  let dealt = 0
  let shown = 0
  let full = 0 // when everything was ready
  const tick = (now: number) => {
    if (waiting.length && now - lastDeal >= DEAL_GAP) {
      // The front card covers the others, so it goes last.
      const next = waiting.findIndex(card => dealt === cards.length - 1 || !card.matches('.fan__card--center'))
      if (next >= 0) {
        waiting.splice(next, 1)[0].classList.add('is-dealt')
        dealt++
        lastDeal = now
      }
    }
    const timedOut = now - start > MAX_WAIT
    const target = timedOut ? 1 : (dealt + settled) / (cards.length + 1)
    shown += (target - shown) * 0.16
    if (target === 1 && shown > 0.99) shown = 1
    count.textContent = `${Math.round(shown * 100)}%`
    bar.style.transform = `scaleX(${shown})`
    if (shown === 1 && !full) full = now
    if (full && now - full >= HOLD) leave()
    else requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  const leave = () => {
    const inView = place()
    pile.getBoundingClientRect() // applies that position before the flight starts
    cover.classList.add('is-leaving')
    // Someone who arrives further down the page doesn't see the hero: just fade.
    if (inView) {
      cards.forEach(card => card.classList.add('is-dealt'))
      cover.classList.add('is-flying')
      pile.style.transform = 'none'
    }
    window.dispatchEvent(new Event(DONE))
    setTimeout(() => finish(cover), inView ? FLIGHT + 80 : 400)
  }
}
