/**
 * The ribbon of project screens in "Selected work", drawn with plain WebGL2.
 *
 * Scrolling through the section moves the cards along a winding path: in from far away,
 * once around close to the visitor, and off into the distance. As each card leaves the
 * path it flies to its slot, an ordinary HTML button in the grid, and stays there.
 *
 * World units: the camera sits at 0,0,0 and looks along -z.
 */

const CARD_W = 2.1
const CARD_H = 1.32
const STEP = CARD_W + 0.03 // distance between cards along the path
const SEGMENTS = 28 // a card bends along the path in this many steps
const GRID_Z = 8 // distance of the grid the cards land in
const SAMPLES = 1200

// Shares of the section's scroll distance (0..1)
const RIBBON_START = 0.03
const RIBBON_END = 0.78
const LANDING = 0.11 // how long one card takes from the path to its slot
/** From here on every card is in its slot. */
export const LANDED = RIBBON_END + LANDING

const VERTEX = `#version 300 es
in vec3 position; in vec2 corner;
uniform vec2 lens;               // tan of half the view angle, across and up
out vec2 uv;
void main() {
  uv = corner;
  gl_Position = vec4(position.xy / lens, (-position.z - 0.2) * 1.002, -position.z);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D image;
uniform vec2 crop;               // visible share of the image
uniform float loaded, light;
out vec4 color;
const float ASPECT = ${(CARD_W / CARD_H).toFixed(4)}, RADIUS = 0.03;
void main() {
  vec2 q = (abs(uv - 0.5) - 0.5) * vec2(ASPECT, 1.0) + RADIUS;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - RADIUS;
  float alpha = 1.0 - smoothstep(-fwidth(d), 0.0, d);
  if (alpha < 0.01) discard;
  vec2 p = uv;
  if (!gl_FrontFacing) p.x = 1.0 - p.x; // seen from behind, still the right way round
  vec3 c = mix(vec3(0.09, 0.09, 0.11), texture(image, (p - 0.5) * crop + 0.5).rgb, loaded);
  color = vec4(c * light, 1.0) * alpha;
}`

type Vec3 = [number, number, number]

interface Card {
  buffer: WebGLBuffer
  vao: WebGLVertexArrayObject
  points: Float32Array // x, y, z of the top and bottom edge at every segment
  texture: WebGLTexture | null
  aspect: number
  loaded: number // 0..1, fades in
  light: number // current brightness
  on: boolean // matches the filter
  place: 'hidden' | 'ribbon' | 'slot'
  depth: number
}

interface Slot {
  x: number
  y: number
  w: number
  h: number
}

export interface RibbonOptions {
  images: string[]
  /** The tall element whose scrolling drives the ribbon. The canvas is in its sticky child. */
  track: HTMLElement
  /** The elements the cards land on, one per image. */
  slots: HTMLElement[]
  /** Runs on every drawn frame with the smoothed progress through the section, 0..1. */
  onProgress: (progress: number) => void
  onLand: (index: number, landed: boolean) => void
  /** The moving card under the mouse, with the mouse position inside the canvas. */
  onHover: (index: number | null, x: number, y: number) => void
  onOpen: (index: number) => void
  onLost: () => void
}

export interface Ribbon {
  setActive: (active: boolean[]) => void
  destroy: () => void
}

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** How far `x` is on its way from `a` to `b`, 0..1. */
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a))
export const easeOut = (t: number) => 1 - (1 - t) ** 3

/** The path, as points and directions at equal distances. `rise` stretches it upwards. */
function buildPath(rise: number) {
  const raw: Vec3[] = []
  const N = 3000
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const angle = mix(-1.5, Math.PI * 2 + 1.35, t)
    const cos = Math.cos(angle)
    const u = 2 * t - 1
    // A shallow arc close to the camera, then long runs far behind it.
    const depth = cos > 0 ? 7.6 + 16.4 * cos ** 0.9 : 7.6 + 2.2 * cos
    // Both ends run out past the sides of the screen.
    const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1)
    raw.push([
      edge * Math.sin(angle) * depth * 0.561,
      Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.315 * rise,
      -depth,
    ])
  }
  const lengths = [0]
  for (let i = 1; i <= N; i++) {
    const [a, b] = [raw[i - 1], raw[i]]
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
  }
  const length = lengths[N]
  const points: Vec3[] = []
  for (let i = 0, k = 1; i <= SAMPLES; i++) {
    const s = (i / SAMPLES) * length
    while (k < N && lengths[k] < s) k++
    const f = clamp((s - lengths[k - 1]) / (lengths[k] - lengths[k - 1]))
    points.push(raw[k].map((v, axis) => mix(raw[k - 1][axis], v, f)) as Vec3)
  }
  // Measured over a few samples, so that small kinks in the path don't twist the cards.
  const directions = points.map((_, i) => {
    const a = points[Math.max(0, i - 6)]
    const b = points[Math.min(SAMPLES, i + 6)]
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const size = Math.hypot(...d)
    return d.map(v => v / size) as Vec3
  })
  return { points, directions, length }
}

/** Returns null when WebGL2 is not available. */
export function createRibbon(canvas: HTMLCanvasElement, options: RibbonOptions): Ribbon | null {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context || context.isContextLost()) return null
  const gl = context
  const { images, track, slots: slotElements, onProgress, onLand, onHover, onOpen, onLost } = options
  const count = images.length

  // ---------- Program and geometry ----------
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Ribbon shader:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const u = Object.fromEntries(
    ['lens', 'crop', 'loaded', 'light'].map(name => [name, gl.getUniformLocation(program, name)]),
  )
  const positionAttribute = gl.getAttribLocation(program, 'position')
  const cornerAttribute = gl.getAttribLocation(program, 'corner')

  const corners = new Float32Array((SEGMENTS + 1) * 4)
  for (let i = 0; i <= SEGMENTS; i++) corners.set([i / SEGMENTS, 0, i / SEGMENTS, 1], i * 4)
  const cornerBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)

  const cards = images.map<Card>(() => {
    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    const points = new Float32Array((SEGMENTS + 1) * 6)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(positionAttribute)
    gl.vertexAttribPointer(positionAttribute, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer)
    gl.enableVertexAttribArray(cornerAttribute)
    gl.vertexAttribPointer(cornerAttribute, 2, gl.FLOAT, false, 0, 0)
    return { buffer, vao, points, texture: null, aspect: 4 / 3, loaded: 0, light: 1, on: true, place: 'hidden', depth: 0 }
  })
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')

  // ---------- State ----------
  let path = buildPath(1)
  let rise = 1
  let enter = 0 // where on the path a card comes onto the screen, and where it has left it
  let leave = 1
  let width = 1
  let height = 1
  let lensX = 1
  let lensY = 1
  let slots: Slot[] = []
  let progress = -1 // -1: not placed yet, so the first frame starts where the page is
  let hovered: number | null = null
  let visible = false
  let frame = 0
  let last = 0
  let destroyed = false
  const requested = new Set<number>()

  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    // The path fits the width of a wide screen. A tall one gets a closer, steeper view.
    const aspect = width / height
    const tall = 1 - span(aspect, 0.6, 1.3)
    lensX = aspect > 16 / 9 ? 0.3153 * aspect : mix(0.561, 0.36, tall)
    lensY = lensX / aspect
    const nextRise = mix(1, 1.45, tall)
    if (nextRise !== rise) path = buildPath((rise = nextRise))

    const onScreen = path.points.map(([x, y, z]) => Math.abs(x / z) < lensX && Math.abs(y / z) < lensY)
    const spacing = path.length / SAMPLES
    enter = Math.max(CARD_W / 2, onScreen.indexOf(true) * spacing - CARD_W / 2)
    leave = Math.min(path.length - CARD_W / 2, onScreen.lastIndexOf(true) * spacing + CARD_W / 2)

    const box = canvas.getBoundingClientRect()
    const unit = (2 * GRID_Z * lensX) / width // world units per CSS pixel on the grid
    slots = slotElements.map(el => {
      const r = el.getBoundingClientRect()
      return {
        x: (r.left - box.left + r.width / 2 - width / 2) * unit,
        y: (height / 2 - (r.top - box.top + r.height / 2)) * unit,
        w: r.width * unit,
        h: r.height * unit,
      }
    })
    wake()
  }

  const load = async (index: number) => {
    if (requested.has(index)) return
    requested.add(index)
    try {
      const img = new Image()
      img.src = images[index]
      await img.decode()
      const scale = Math.min(1, (width < 700 ? 640 : 1200) / img.naturalWidth)
      const bitmap = await createImageBitmap(img, {
        resizeWidth: Math.round(img.naturalWidth * scale),
        resizeHeight: Math.round(img.naturalHeight * scale),
        resizeQuality: 'high',
      })
      if (destroyed) return
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      cards[index].aspect = bitmap.width / bitmap.height
      cards[index].texture = texture
      bitmap.close()
      wake()
    } catch {
      setTimeout(() => {
        requested.delete(index) // then it can be tried again
        wake()
      }, 5000)
    }
  }

  // ---------- Placing the cards ----------
  /** Bends a card along the path, with its middle at distance `s`. */
  const placeOnPath = (card: Card, s: number) => {
    for (let i = 0; i <= SEGMENTS; i++) {
      const f = clamp((s + (i / SEGMENTS - 0.5) * CARD_W) / path.length) * SAMPLES
      const k = Math.min(SAMPLES - 1, Math.floor(f))
      const at = (list: Vec3[], axis: number) => mix(list[k][axis], list[k + 1][axis], f - k)
      const [dx, dy, dz] = [0, 1, 2].map(axis => at(path.directions, axis))
      // Upright, leaning a little into the turn: "up" at a right angle to the path.
      const up = [-dy * dx, 1 - dy * dy, -dy * dz]
      const half = CARD_H / 2 / Math.hypot(...up)
      for (let axis = 0; axis < 3; axis++) {
        const p = at(path.points, axis)
        card.points[i * 6 + axis] = p + up[axis] * half
        card.points[i * 6 + 3 + axis] = p - up[axis] * half
      }
    }
    card.depth = -card.points[(SEGMENTS / 2) * 6 + 2]
  }

  /** Flies a card in from outside the screen (t = 0) to its slot (t = 1). */
  const placeInSlot = (card: Card, slot: Slot, t: number) => {
    const away = 1 - t
    const viewW = 2 * GRID_Z * lensX
    const viewH = 2 * GRID_Z * lensY
    const side = slot.x / (viewW / 2) // -1..1 across the screen
    const vertical = slot.y >= -0.001 ? 1 : -1
    const middle = Math.abs(side) < 0.2 // these come straight from above or below
    const x = slot.x + (middle ? 0 : Math.sign(side) * viewW * 0.8 * away)
    const y = slot.y + vertical * viewH * (middle ? 1.1 : 0.34) * away
    const tilt = away * 0.3 * vertical * (side || 0.3)
    const cos = Math.cos(tilt)
    const sin = Math.sin(tilt)
    for (let i = 0; i <= SEGMENTS; i++) {
      const px = (i / SEGMENTS - 0.5) * slot.w
      const z = -GRID_Z - away * 0.6 * Math.sin((i / SEGMENTS) * Math.PI)
      for (const [offset, py] of [
        [0, slot.h / 2],
        [3, -slot.h / 2],
      ]) {
        card.points.set([x + px * cos - py * sin, y + px * sin + py * cos, z], i * 6 + offset)
      }
    }
    card.depth = GRID_Z
  }

  const place = () => {
    const total = leave - enter + count * STEP
    const head = enter + total * span(progress, RIBBON_START, RIBBON_END)
    cards.forEach((card, i) => {
      const s = head - i * STEP
      let landed = false
      if (s < leave) {
        card.place = s > enter ? 'ribbon' : 'hidden'
        if (card.place === 'ribbon') placeOnPath(card, s)
      } else {
        const start = mix(RIBBON_START, RIBBON_END, (leave - enter + i * STEP) / total)
        const t = easeOut(span(progress, start, start + LANDING))
        card.place = t > 0.001 && slots[i] ? 'slot' : 'hidden'
        if (card.place === 'slot') placeInSlot(card, slots[i], t)
        landed = t > 0.97
      }
      onLand(i, landed)
      if (s > enter - 4 * STEP) load(i) // a little before it comes into view
    })
  }

  // ---------- Drawing ----------
  const draw = () => {
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(u.lens, lensX, lensY)
    // Furthest first, so that the soft edges blend with what is behind them.
    const order = cards.filter(c => c.place !== 'hidden').sort((a, b) => b.depth - a.depth)
    for (const card of order) {
      gl.bindVertexArray(card.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, card.buffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, card.points)
      gl.bindTexture(gl.TEXTURE_2D, card.texture)
      const aspect = CARD_W / CARD_H
      gl.uniform2f(u.crop, Math.min(1, aspect / card.aspect), Math.min(1, card.aspect / aspect))
      gl.uniform1f(u.loaded, card.loaded)
      gl.uniform1f(u.light, card.light)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2)
    }
  }

  const readScroll = () => {
    const distance = track.offsetHeight - canvas.parentElement!.offsetHeight
    const top = canvas.getBoundingClientRect().top - track.getBoundingClientRect().top
    return distance > 0 ? clamp(top / distance) : 0
  }

  const tick = (now: number) => {
    frame = 0
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false

    const target = readScroll()
    if (progress < 0) progress = target
    progress += (target - progress) * (1 - Math.exp(-dt * 6))
    if (Math.abs(target - progress) < 0.00005) progress = target
    else busy = true

    for (const card of cards) {
      const light = card.on ? 1 : 0.16
      const loaded = card.texture ? 1 : 0
      if (Math.abs(light - card.light) > 0.004 || Math.abs(loaded - card.loaded) > 0.004) {
        const ease = 1 - Math.exp(-dt * 9)
        card.light += (light - card.light) * ease
        card.loaded += (loaded - card.loaded) * ease
        busy = true
      }
    }

    place()
    draw()
    onProgress(progress)
    if (busy) wake()
  }
  const wake = () => {
    if (frame || !visible || destroyed) return
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // ---------- Pointer ----------
  /** The nearest card still on the ribbon at a point in the canvas. */
  const cardAt = (px: number, py: number) => {
    let found: number | null = null
    let nearest = Infinity
    cards.forEach((card, index) => {
      if (card.place !== 'ribbon' || !card.on) return
      const screen = (k: number) => {
        const [x, y, z] = card.points.subarray(k * 3, k * 3 + 3)
        return [(x / -z / lensX + 1) * (width / 2), (1 - y / -z / lensY) * (height / 2)]
      }
      for (let i = 0; i < SEGMENTS; i++) {
        const quad = [screen(i * 2), screen(i * 2 + 2), screen(i * 2 + 3), screen(i * 2 + 1)]
        const sides = quad.map(([ax, ay], k) => {
          const [bx, by] = quad[(k + 1) % 4]
          return (bx - ax) * (py - ay) - (by - ay) * (px - ax)
        })
        const depth = -card.points[i * 6 + 2]
        if (depth < nearest && (sides.every(v => v >= 0) || sides.every(v => v <= 0))) {
          nearest = depth
          found = index
        }
      }
    })
    return found
  }
  const locate = (e: MouseEvent) => {
    const box = canvas.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    return { x, y, index: cardAt(x, y) }
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const { x, y, index } = locate(e)
    hovered = index
    canvas.style.cursor = index === null ? '' : 'pointer'
    onHover(index, x, y)
  }
  const clearHover = () => {
    if (hovered === null) return
    hovered = null
    canvas.style.cursor = ''
    onHover(null, 0, 0)
  }
  const onClick = (e: MouseEvent) => {
    const { index } = locate(e)
    if (index !== null) onOpen(index)
  }
  const onScroll = () => {
    clearHover() // the card has moved on from under the mouse
    wake()
  }
  const onContextLost = (e: Event) => {
    e.preventDefault()
    if (!destroyed) onLost()
  }

  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', clearHover)
  canvas.addEventListener('click', onClick)
  canvas.addEventListener('webglcontextlost', onContextLost)
  window.addEventListener('scroll', onScroll, { passive: true })
  const resizer = new ResizeObserver(resize)
  resizer.observe(canvas)
  slotElements.forEach(el => resizer.observe(el))
  // Nothing is drawn or downloaded until the section is close to the screen.
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      wake()
    },
    { rootMargin: '300px 0px' },
  )
  observer.observe(track)

  return {
    setActive(active) {
      active.forEach((on, i) => (cards[i].on = on))
      wake()
    },
    destroy() {
      destroyed = true
      cancelAnimationFrame(frame)
      resizer.disconnect()
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', clearHover)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      for (const card of cards) {
        gl.deleteTexture(card.texture)
        gl.deleteBuffer(card.buffer)
        gl.deleteVertexArray(card.vao)
      }
      gl.deleteBuffer(cornerBuffer)
      gl.deleteProgram(program)
    },
  }
}
