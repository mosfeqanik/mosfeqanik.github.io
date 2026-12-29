/**
 * The curved 3D ribbon of project screens in "Selected work": a tilted cylinder drawn
 * with plain WebGL2. Only the half that faces the visitor is drawn, so the ring can hold
 * any number of projects: each one gets its image as it comes round from behind.
 *
 * Positions are in panels: `offset` is the panel in the middle (2 = the third project).
 */

const STEP = Math.PI / 4 // angle one panel covers
const GAP = 0.018 // gap between panels, as a share of STEP
const ASPECT = 1.42 // panel width / height
const TILT = (-7 * Math.PI) / 180
const CAMERA = 2.7 // camera distance, in radii
const EDGE = Math.acos(1 / (1 + CAMERA)) // angle where the ring turns out of sight
const SEGMENTS = 40
const DRIFT = 0.13 // panels per second
const MAX_TEXTURE = 1280

const VERTEX = `#version 300 es
in vec2 a;                       // x: 0..1 along the panel, y: -1..1
uniform float start, arc, radius, halfHeight, tilt;
uniform vec2 view;
out vec2 uv; out float facing;
void main() {
  float t = start + a.x * arc;
  vec2 p = vec2(radius * sin(t), a.y * halfHeight);
  float depth = radius * (1.0 - cos(t));
  float w = 1.0 + depth / (radius * ${CAMERA.toFixed(2)});
  p = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * p;
  gl_Position = vec4(p * 2.0 / view, 0.0, w);
  uv = vec2(a.x, 0.5 - a.y * 0.5);
  facing = cos(t);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; in float facing;
uniform sampler2D image;
uniform vec2 crop, size;         // crop: visible share of the image, size: panel in px
uniform float loaded, light;
out vec4 color;
void main() {
  vec2 q = abs(uv - 0.5) * size - size * 0.5 + 6.0;
  float d = length(max(q, 0.0)) - 6.0;
  float alpha = 1.0 - smoothstep(-0.7, 0.7, d / max(fwidth(d), 0.001));
  vec3 c = mix(vec3(0.09, 0.09, 0.11), texture(image, (uv - 0.5) * crop + 0.5).rgb, loaded);
  c *= light * mix(0.22, 1.0, smoothstep(0.1, 0.85, facing));
  color = vec4(c, 1.0) * alpha;
}`

interface Panel {
  texture: WebGLTexture | null
  aspect: number
  loaded: number // 0..1, fades in
  light: number // current brightness
  on: boolean // matches the filter
}

export interface RibbonOptions {
  images: string[]
  reducedMotion: boolean
  onFront: (index: number) => void
  onOpen: (index: number) => void
  onLost: () => void
}

export interface Ribbon {
  goTo: (index: number) => void
  setActive: (active: boolean[]) => void
  setPlaying: (playing: boolean) => void
  destroy: () => void
}

const wrap = (n: number, size: number) => ((n % size) + size) % size

/** Returns null when WebGL2 is not available. */
export function createRibbon(canvas: HTMLCanvasElement, options: RibbonOptions): Ribbon | null {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context || context.isContextLost()) return null
  const gl = context

  const { images, reducedMotion, onFront, onOpen, onLost } = options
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
    ['start', 'arc', 'radius', 'halfHeight', 'tilt', 'view', 'crop', 'size', 'loaded', 'light'].map(name => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  )
  const strip = new Float32Array((SEGMENTS + 1) * 4)
  for (let i = 0; i <= SEGMENTS; i++) strip.set([i / SEGMENTS, -1, i / SEGMENTS, 1], i * 4)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW)
  const a = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')

  // ---------- State ----------
  const panels = images.map<Panel>(() => ({ texture: null, aspect: ASPECT, loaded: 0, light: 1, on: true }))
  const requested = new Set<number>()
  let width = 1
  let height = 1
  let radius = 1
  let halfHeight = 1
  let offset = reducedMotion ? 0 : -1.6 // slides in from the side the first time it is seen
  let velocity = 0
  let target: number | null = 0
  let front = 0
  let playing = false
  let hovered: number | null = null
  let drag: { x: number; startX: number; time: number; moved: boolean } | null = null
  let visible = false
  let frame = 0
  let last = 0
  let destroyed = false

  const resize = () => {
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    // As large as fits: at radius 1, find how far the tilted ribbon reaches above its centre.
    let reach = 0
    for (let t = 0; t <= EDGE; t += 0.05) {
      const scale = 1 / (1 + (1 - Math.cos(t)) / CAMERA)
      reach = Math.max(reach, scale * (STEP / ASPECT / 2 + Math.sin(t) * Math.sin(-TILT)))
    }
    radius = Math.min(Math.max(width * 0.55, 430), 900, (height / 2 - 6) / reach)
    halfHeight = (radius * STEP * (1 - GAP)) / ASPECT / 2
    wake()
  }

  const load = async (index: number) => {
    if (requested.has(index)) return
    requested.add(index)
    try {
      const img = new Image()
      img.src = images[index]
      await img.decode()
      const scale = Math.min(1, MAX_TEXTURE / img.naturalWidth)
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
      panels[index].aspect = bitmap.width / bitmap.height
      panels[index].texture = texture
      bitmap.close()
      wake()
    } catch {
      setTimeout(() => requested.delete(index), 5000) // then it can be tried again
    }
  }

  // ---------- Drawing ----------
  const draw = () => {
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(u.radius, radius)
    gl.uniform1f(u.halfHeight, halfHeight)
    gl.uniform1f(u.tilt, TILT)
    gl.uniform2f(u.view, width, height)
    const reach = Math.ceil(EDGE / STEP + 0.5)
    const middle = Math.round(offset)
    // Outermost first, so nearer panels cover the ones turning away.
    const order = Array.from({ length: reach * 2 + 1 }, (_, i) => middle - reach + i).sort(
      (p, q) => Math.abs(q - offset) - Math.abs(p - offset),
    )
    for (const position of order) {
      const index = wrap(position, count)
      load(index)
      const from = (position - offset - 0.5 + GAP / 2) * STEP
      const start = Math.max(from, -EDGE)
      const end = Math.min(from + STEP * (1 - GAP), EDGE)
      if (end <= start) continue
      const panel = panels[index]
      gl.bindTexture(gl.TEXTURE_2D, panel.texture)
      gl.uniform1f(u.start, from)
      gl.uniform1f(u.arc, STEP * (1 - GAP))
      gl.uniform2f(u.crop, Math.min(1, ASPECT / panel.aspect), Math.min(1, panel.aspect / ASPECT))
      gl.uniform2f(u.size, halfHeight * 2 * ASPECT, halfHeight * 2)
      gl.uniform1f(u.loaded, panel.loaded)
      gl.uniform1f(u.light, panel.light)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2)
    }
  }

  const tick = (now: number) => {
    frame = 0
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false

    if (!drag) {
      if (target !== null) {
        offset = reducedMotion ? target : offset + (target - offset) * (1 - Math.exp(-dt * 4.5))
        velocity = 0
        if (Math.abs(target - offset) < 0.002) {
          offset = target
          target = null
        }
        busy = true
      } else {
        const goal = playing && hovered === null ? DRIFT : 0
        velocity += (goal - velocity) * (1 - Math.exp(-dt * 2.6))
        if (goal === 0 && Math.abs(velocity) < 0.002) velocity = 0
        offset += velocity * dt
        busy = goal !== 0 || velocity !== 0
      }
    }

    panels.forEach((panel, i) => {
      const light = panel.on ? (hovered === null || hovered === i ? 1 : 0.5) : 0.1
      const loaded = panel.texture ? 1 : 0
      const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 9)
      if (Math.abs(light - panel.light) > 0.004 || Math.abs(loaded - panel.loaded) > 0.004) {
        panel.light += (light - panel.light) * ease
        panel.loaded += (loaded - panel.loaded) * ease
        busy = true
      }
    })

    draw()
    // On the way to a chosen project, report that one and not those passing by.
    const nearest = wrap(target ?? Math.round(offset), count)
    if (nearest !== front) onFront((front = nearest))
    if (busy) wake()
  }
  const wake = () => {
    if (frame || !visible || destroyed) return
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // ---------- Pointer ----------
  /** The ribbon position (in panels) under a pointer, or null when it is off the ribbon. */
  const positionAt = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    const px = e.clientX - rect.left - width / 2
    const py = height / 2 - (e.clientY - rect.top)
    const x = px * Math.cos(TILT) + py * Math.sin(TILT)
    const y = -px * Math.sin(TILT) + py * Math.cos(TILT)
    const scale = (t: number) => 1 / (1 + (1 - Math.cos(t)) / CAMERA)
    let lo = -EDGE
    let hi = EDGE
    if (Math.abs(x) > radius * Math.sin(EDGE) * scale(EDGE)) return null
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (radius * Math.sin(mid) * scale(mid) < x) lo = mid
      else hi = mid
    }
    return Math.abs(y) > halfHeight * scale(lo) ? null : Math.round(offset + lo / STEP)
  }

  const setHover = (position: number | null) => {
    const index = position === null ? null : wrap(position, count)
    const next = index !== null && panels[index].on ? index : null
    canvas.style.cursor = drag?.moved ? 'grabbing' : next === null ? 'grab' : 'pointer'
    if (next !== hovered) {
      hovered = next
      wake()
    }
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    drag = { x: e.clientX, startX: e.clientX, time: e.timeStamp, moved: false }
    target = null
    velocity = 0
    canvas.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (drag) {
      if (Math.abs(e.clientX - drag.startX) > 6) drag.moved = true
      if (drag.moved) {
        const delta = -(e.clientX - drag.x) / (radius * STEP)
        const seconds = Math.max((e.timeStamp - drag.time) / 1000, 0.001)
        offset += delta
        velocity = velocity * 0.6 + Math.max(-6, Math.min(6, delta / seconds)) * 0.4
      }
      drag.x = e.clientX
      drag.time = e.timeStamp
      canvas.style.cursor = 'grabbing'
      wake()
    } else if (e.pointerType !== 'touch') {
      setHover(positionAt(e))
    }
  }
  const onUp = (e: PointerEvent) => {
    if (!drag) return
    const { moved, time } = drag
    drag = null
    if (moved) {
      if (reducedMotion || e.timeStamp - time > 80) velocity = 0 // held still before letting go
    } else {
      const position = positionAt(e)
      if (position !== null) {
        target = position
        const index = wrap(position, count)
        if (panels[index].on) onOpen(index)
      }
    }
    if (e.pointerType !== 'touch') setHover(positionAt(e))
    wake()
  }
  const onCancel = () => {
    drag = null
    wake()
  }
  const onLeave = () => setHover(null)
  const onContextLost = (e: Event) => {
    e.preventDefault()
    onLost()
  }

  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onCancel)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('webglcontextlost', onContextLost)
  const resizer = new ResizeObserver(resize)
  resizer.observe(canvas)
  // Nothing is drawn or downloaded until the ribbon is close to the screen.
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      wake()
    },
    { rootMargin: '200px 0px' },
  )
  observer.observe(canvas)

  return {
    goTo(index) {
      const base = Math.round(target ?? offset)
      let delta = wrap(index - base, count)
      if (delta > count / 2) delta -= count
      target = base + delta
      wake()
    },
    setActive(active) {
      active.forEach((on, i) => (panels[i].on = on))
      wake()
    },
    setPlaying(next) {
      playing = next
      wake()
    },
    destroy() {
      destroyed = true
      cancelAnimationFrame(frame)
      resizer.disconnect()
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      panels.forEach(p => gl.deleteTexture(p.texture))
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
