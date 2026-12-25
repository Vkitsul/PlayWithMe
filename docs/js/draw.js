// Shared colors and drawing helpers: toy colors, one dark ink for every outline, one lamp up on the left.

export const C = {
  ink: '#24213B',
  cream: '#FFF3DE',
  blue: '#3E8BFF',
  red: '#FF5A6B',
  yellow: '#FFC93D',
  orange: '#FF8F3A',
  green: '#37B26C',
  teal: '#16A085',
  purple: '#A86BF0',
  pink: '#FF9EB8',
  wood: '#F2C88E',
  white: '#FFFFFF',
}

export const PLAYER_COLOR = [C.blue, C.red]
export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif'

export function circle(ctx, x, y, r) {
  ctx.beginPath()
  // Things that shrink away may overshoot, and a negative radius would stop the game.
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
}

/** Pictures of light painted once and stretched over every round thing: far cheaper than a gradient each time. */
const lights = {}
function light(name, paint) {
  if (lights[name]) return lights[name]
  const c = (lights[name] = document.createElement('canvas'))
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  ctx.translate(64, 64)
  paint(ctx, (x, y, r0, r1, stops) => {
    const g = ctx.createRadialGradient(x, y, r0, x * 0.2, y * 0.2, r1)
    for (const [at, color] of stops) g.addColorStop(at, color)
    ctx.fillStyle = g
    circle(ctx, 0, 0, 64)
    ctx.fill()
  })
  return c
}
/** A lamp up on the left: a bright side, a dark rim, and light thrown back from the floor onto the belly. */
const ball = () => light('ball', (ctx, wash) => {
  wash(-20, -26, 0, 66, [[0, 'rgba(255,255,255,0.5)'], [0.38, 'rgba(255,255,255,0.12)'], [0.6, 'rgba(36,33,59,0)'], [0.86, 'rgba(36,33,59,0.2)'], [1, 'rgba(36,33,59,0.4)']])
  ctx.beginPath()
  ctx.ellipse(12, 47, 28, 9, -0.22, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.13)'
  ctx.fill()
})
const shade = () => light('shade', (ctx, wash) => wash(0, 0, 0, 64, [[0, 'rgba(24,20,48,0.5)'], [0.62, 'rgba(24,20,48,0.36)'], [1, 'rgba(24,20,48,0)']]))

/** Round toy piece: ink outline, lit like a ball, with a soft shadow on the ground. */
export function disc(ctx, x, y, r, fill, line = 3, shadow = true) {
  r = Math.max(0, r)
  if (shadow && r > 2) {
    const s = r * 1.24
    ctx.drawImage(shade(), x - s + r * 0.12, y - s + r * 0.24 + 1, s * 2, s * 2)
  }
  ctx.fillStyle = fill
  circle(ctx, x, y, r)
  ctx.fill()
  if (line && r > 5) {
    // Wide discs are plates and dials rather than balls: the light on them is fainter.
    const a = ctx.globalAlpha
    ctx.globalAlpha = a * Math.min(1, Math.max(0.35, 1.5 - r / 60))
    ctx.drawImage(ball(), x - r, y - r, r * 2, r * 2)
    ctx.globalAlpha = a
    circle(ctx, x, y, r)
  }
  if (line) {
    ctx.lineWidth = line
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
}

/** White highlight in the top-left so flat discs read as shiny balls. */
export function shine(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.32, y - r * 0.4, r * 0.35, r * 0.21, -0.5, 0, Math.PI * 2)
  ctx.fill()
}

/** Toy block: with an outline it is lit from above and throws a short shadow. */
export function box(ctx, x, y, w, h, fill, { stroke = null, line = 0, r = 0 } = {}) {
  const solid = stroke && line && w > 18 && h > 18 && fill?.[0] === '#', m = solid && ctx.getTransform(), up = solid && m.a * m.d - m.b * m.c < 0
  if (solid) {
    ctx.beginPath()
    ctx.roundRect(x + 1, y + (up ? -5 : 5), w, h, r)
    ctx.fillStyle = 'rgba(24,20,48,0.24)'
    ctx.fill()
  }
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
    if (solid) {
      // Brighter towards the lamp, then a lit top edge and a shaded lower lip. Mirrored drawings keep the light above.
      const g = ctx.createLinearGradient(0, up ? y + h : y, 0, up ? y : y + h), d = Math.min(5, h * 0.1) + line / 2
      g.addColorStop(0, 'rgba(255,255,255,0.2)')
      g.addColorStop(0.45, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(36,33,59,0.16)')
      ctx.fillStyle = g
      ctx.fill()
      for (const [lit, color] of [[true, 'rgba(255,255,255,0.4)'], [false, 'rgba(36,33,59,0.14)']]) {
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, r)
        ctx.roundRect(x, lit !== up ? y + d : y, w, h - d, r)
        ctx.fillStyle = color
        ctx.fill('evenodd')
      }
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
    }
  }
  if (stroke && line) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = line
    ctx.stroke()
  }
}

export function seg(ctx, ax, ay, bx, by, color, width) {
  ctx.beginPath()
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.stroke()
}

/** Chunky rounded text with an ink outline, rotated to face its reader. */
export function label(ctx, str, x, y, size, { fill = C.white, outline = C.ink, angle = 0, alpha = 1, scale = 1, align = 'center', plate = /\bthem\b| · |\d of \d|^\d+ ?[–-] ?\d+$/.test(str) } = {}) {
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.font = `900 ${size}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  // The line with the score lies on busy scenery: a dark plate keeps it readable.
  if (plate && outline && size < 19 && align === 'center') {
    const w = ctx.measureText(str).width + size * 1.3
    box(ctx, -w / 2, -size * 0.85, w, size * 1.65, 'rgba(36,33,59,0.62)', { r: size * 0.82 })
  }
  if (outline) {
    ctx.lineWidth = size * 0.16
    ctx.lineJoin = 'round'
    ctx.strokeStyle = outline
    ctx.strokeText(str, 0, 0)
    if (size >= 18) ctx.strokeText(str, 0, size * 0.07)
  }
  ctx.fillStyle = fill
  ctx.fillText(str, 0, 0)
  ctx.restore()
}

/** A cartoon ribbon banner centered on (0, 0), with folded tails, for a text `w` wide and `h` tall. */
export function ribbon(ctx, w, h, fill) {
  const a = w / 2, b = h / 2, tail = h * 0.62, dip = h * 0.2
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4
  ctx.strokeStyle = C.ink
  for (const k of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(k * (a - 10), -b + dip)
    ctx.lineTo(k * (a + tail), -b + dip)
    ctx.lineTo(k * (a + tail * 0.62), dip)
    ctx.lineTo(k * (a + tail), b + dip)
    ctx.lineTo(k * (a - 10), b + dip)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.fillStyle = 'rgba(36,33,59,0.28)'
    ctx.fill()
    ctx.stroke()
    // The fold behind the front piece.
    ctx.beginPath()
    ctx.moveTo(k * a, b)
    ctx.lineTo(k * (a - 13), b)
    ctx.lineTo(k * (a - 13), b + dip)
    ctx.closePath()
    ctx.fillStyle = C.ink
    ctx.fill()
  }
  box(ctx, -a, -b, w, h, fill, { stroke: C.ink, line: 4, r: 7 })
  box(ctx, -a + 7, -b + 5, w - 14, h * 0.16, 'rgba(255,255,255,0.35)', { r: 3 })
}

export function wrapLines(ctx, str, size, maxWidth) {
  ctx.font = `900 ${size}px ${FONT}`
  const lines = []
  let line = ''
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** Eyes closed for a moment every few seconds; `seed` keeps two blobs out of sync. */
export const blinking = (time, seed = 0) => (time + seed) % 3.7 > 3.58

/**
 * Every blob is made of jelly: it stretches along its way, and when it stops or bumps it squashes and wobbles back.
 * Nobody has to say how fast a blob goes: each one is found again among those of the frame before.
 */
let before = [], now = [], step = 0
export function nextFrame(dt) {
  if (dt <= 0) return
  before = now
  now = []
  step = Math.min(dt, 1 / 30)
}
const LAZY = 0.00028, STIFF = 420, LOOSE = 15, MOST = 0.2
function jelly(ctx, x, y, r, color) {
  const m = ctx.getTransform(), size = Math.hypot(m.a, m.b), X = (m.a * x + m.c * y + m.e) / size, Y = (m.b * x + m.d * y + m.f) / size
  let old = null, near = Math.max(26, r * 1.6)
  for (const b of before) if (b.color === color && Math.abs(b.r - r) < r * 0.2) {
    const d = Math.hypot(b.X - X, b.Y - Y)
    if (d < near) (near = d), (old = b)
  }
  const me = { color, r, X, Y, sx: 0, sy: 0, vx: 0, vy: 0 }
  now.push(me)
  if (!old || !step) return null
  // A spring drags the shape behind the speed, so a sudden stop makes it overshoot.
  const wantX = ((X - old.X) / step) * LAZY, wantY = ((Y - old.Y) / step) * LAZY
  me.vx = old.vx + ((wantX - old.sx) * STIFF - old.vx * LOOSE) * step
  me.vy = old.vy + ((wantY - old.sy) * STIFF - old.vy * LOOSE) * step
  me.sx = old.sx + me.vx * step
  me.sy = old.sy + me.vy * step
  const long = Math.hypot(me.sx, me.sy)
  if (long < 0.012) return null
  // Back into the turned or mirrored coordinates it is drawn in.
  return { by: Math.min(MOST, long), way: Math.atan2(m.a * me.sy - m.b * me.sx, (m.d * me.sx - m.c * me.sy)) }
}

/**
 * The round mascot. `angle` turns the face towards its player; `look` is a point the pupils follow.
 * The shine and shadow stay in screen space so light always comes from the same side.
 */
export function blob(ctx, x, y, r, color, { angle = 0, look = null, blink = false, mood = 'happy' } = {}) {
  const soft = jelly(ctx, x, y, r, color)
  ctx.save()
  if (soft) {
    ctx.translate(x, y)
    ctx.rotate(soft.way)
    ctx.scale(1 + soft.by, 1 - soft.by * 0.8)
    ctx.rotate(-soft.way)
    ctx.translate(-x, -y)
  }
  disc(ctx, x, y, r, color, Math.max(3, r * 0.11))
  shine(ctx, x, y, r)
  let px = 0, py = 0
  if (look) {
    const dx = look.x - x, dy = look.y - y
    const c = Math.cos(-angle), s = Math.sin(-angle)
    const fx = dx * c - dy * s, fy = dx * s + dy * c
    const l = Math.hypot(fx, fy) || 1
    px = (fx / l) * r * 0.11
    py = (fy / l) * r * 0.11
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(255,158,184,0.85)'
    ctx.beginPath()
    ctx.ellipse(side * r * 0.6, r * 0.2, r * 0.16, r * 0.09, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.translate(side * r * 0.34, -r * 0.14)
    if (blink) ctx.scale(1, 0.12)
    disc(ctx, 0, 0, r * 0.27, C.white, Math.max(2, r * 0.08), false)
    disc(ctx, px, py + (mood === 'sad' ? r * 0.04 : 0), r * 0.15, C.ink, 0, false)
    disc(ctx, px - r * 0.05, py - r * 0.06, r * 0.055, C.white, 0, false)
    ctx.restore()
  }
  ctx.beginPath()
  if (mood === 'wow') ctx.ellipse(0, r * 0.32, r * 0.13, r * 0.17, 0, 0, Math.PI * 2)
  else if (mood === 'happy') {
    ctx.moveTo(-r * 0.21, r * 0.23)
    ctx.quadraticCurveTo(0, r * 0.29, r * 0.21, r * 0.23)
    ctx.quadraticCurveTo(r * 0.17, r * 0.5, 0, r * 0.5)
    ctx.quadraticCurveTo(-r * 0.17, r * 0.5, -r * 0.21, r * 0.23)
    ctx.closePath()
  }
  else ctx.arc(0, r * 0.38, r * 0.2, Math.PI * 1.2, Math.PI * 1.8)
  // An open mouth: dark red.
  if (mood === 'wow' || mood === 'happy') {
    ctx.fillStyle = '#8E2440'
    ctx.fill()
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = C.ink
  ctx.lineWidth = Math.max(2, r * 0.08)
  ctx.lineCap = 'round'
  ctx.stroke()
  ctx.restore()
  ctx.restore()
}

/** A sheet of squared notebook paper with ring holes along both sides, the same from both ends. */
export function notebook(ctx, x, y, w, h, step = 18) {
  box(ctx, x + 4, y + 8, w, h, 'rgba(36,33,59,0.3)', { r: 14 })
  box(ctx, x + 5, y + 4, w - 4, h, '#E4DCC8', { stroke: C.ink, line: 4, r: 14 })
  box(ctx, x, y, w, h, '#FFFDF4', { stroke: C.ink, line: 4, r: 14 })
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 12)
  ctx.clip()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(80,150,220,0.28)'
  ctx.beginPath()
  for (let i = (w / 2) % step; i < w; i += step) {
    ctx.moveTo(x + i, y)
    ctx.lineTo(x + i, y + h)
  }
  for (let i = (h / 2) % step; i < h; i += step) {
    ctx.moveTo(x, y + i)
    ctx.lineTo(x + w, y + i)
  }
  ctx.stroke()
  ctx.restore()
  const n = Math.max(3, Math.round(h / 46))
  for (let i = 0; i < n; i++) for (const side of [x, x + w]) {
    const cy = y + (h * (i + 0.5)) / n, k = side === x ? 1 : -1
    circle(ctx, side + k * 11, cy, 5)
    ctx.fillStyle = '#3B3566'
    ctx.fill()
    seg(ctx, side - k * 7, cy, side + k * 11, cy, C.ink, 8)
    seg(ctx, side - k * 7, cy, side + k * 11, cy, '#DDE4F0', 4)
  }
}

/** A wobbly crayon line, always the same for the same ends. */
export function crayon(ctx, ax, ay, bx, by, color, width) {
  const d = Math.hypot(bx - ax, by - ay), nx = (by - ay) / d, ny = (ax - bx) / d, n = Math.max(2, Math.round(d / 14))
  for (const [k, w, alpha] of [[0, width, 1], [0.9, width * 0.45, 0.5], [-1.1, width * 0.3, 0.35]]) {
    ctx.save()
    ctx.globalAlpha *= alpha
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const u = i / n, o = Math.sin(i * 2.1 + ax + by) * width * 0.16 + k * width * 0.4
      ctx.lineTo(ax + (bx - ax) * u + nx * o, ay + (by - ay) * u + ny * o)
    }
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = w
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.restore()
  }
}

/** The mascot as an athlete: shoes and hands that swing with `stride`, by default as it moves across the screen. */
export function runner(ctx, x, y, r, color, { angle = 0, stride = ((x + y) / r) * 1.3, ...face } = {}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  const s = Math.sin(stride)
  ctx.lineWidth = Math.max(2, r * 0.11)
  ctx.strokeStyle = C.ink
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * r * 0.45, r * (0.9 + side * s * 0.32), r * 0.32, r * 0.4, 0, 0, Math.PI * 2)
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.stroke()
    circle(ctx, side * r * 1.1, r * (0.12 - side * s * 0.5), r * 0.25)
    ctx.fillStyle = color
    ctx.fill()
    ctx.stroke()
  }
  blob(ctx, 0, 0, r, color, face)
  ctx.restore()
}

/** A strip of ground from (x, y) with lines that run by as `shift` grows. */
export function road(ctx, x, y, w, h, fill, { shift = 0, line = 'rgba(255,255,255,0.75)', lanes = 1 } = {}) {
  box(ctx, x, y, w, h, fill, { r: 12 })
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 12)
  ctx.clip()
  ctx.fillStyle = line
  for (let k = 1; k <= lanes; k++) for (let d = (((shift % 44) + 44) % 44) - 44; d < h; d += 44) ctx.fillRect(x + (w * k) / (lanes + 1) - 2, y + d, 4, 22)
  ctx.restore()
  box(ctx, x, y, w, h, null, { stroke: C.ink, line: 4, r: 12 })
}

/** A chequered line centered on (x, y). */
export function chequers(ctx, x, y, w) {
  const n = Math.round(w / 8), s = w / n
  for (let i = 0; i < n * 2; i++) {
    ctx.fillStyle = ((i % n) + (i >= n ? 1 : 0)) % 2 ? C.ink : C.white
    ctx.fillRect(x - w / 2 + (i % n) * s, y - s + (i >= n ? s : 0), s + 0.3, s + 0.3)
  }
}

/** A racket held at the origin and pointing up. */
export function racket(ctx, handle = 16) {
  for (const [w, col] of [[8, C.ink], [4, '#8A5A34']]) seg(ctx, 0, 0, 0, -handle, col, w)
  ctx.beginPath()
  ctx.ellipse(0, -handle - 14, 12, 16, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  for (let i = -1; i <= 1; i++) {
    seg(ctx, i * 5, -handle - 26, i * 5, -handle - 2, 'rgba(36,33,59,0.5)', 1.2)
    seg(ctx, -9, -handle - 14 + i * 7, 9, -handle - 14 + i * 7, 'rgba(36,33,59,0.5)', 1.2)
  }
}

/** A pointed boat seen from above with the mascot in it; `dip` in -1..1 puts the paddle in on the left or right. */
export function boat(ctx, x, y, len, hull, color, { angle = 0, dip = 0, mood } = {}) {
  const w = len * 0.24
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, -len / 2)
  ctx.quadraticCurveTo(w * 1.5, 0, 0, len / 2)
  ctx.quadraticCurveTo(-w * 1.5, 0, 0, -len / 2)
  ctx.lineJoin = 'round'
  ctx.fillStyle = hull
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = C.ink
  ctx.stroke()
  seg(ctx, 0, -len * 0.36, 0, -len * 0.24, 'rgba(255,255,255,0.7)', 5)
  blob(ctx, 0, 2, w * 0.8, color, { mood })
  ctx.rotate(dip * 0.5)
  for (const [lw, col] of [[8, C.ink], [4, '#E8B36B']]) seg(ctx, -len * 0.42, -w * 0.5, len * 0.42, -w * 0.5, col, lw)
  for (const s of [-1, 1]) box(ctx, s * len * 0.46 - 7, -w * 0.5 - 10, 14, 20, '#FF8F3A', { stroke: C.ink, line: 3, r: 6 })
  ctx.restore()
}

/** A snail seen from above at the origin, its head to the right; hidden leaves only the shell. */
export function snail(ctx, color, { sway = 0, hidden = false } = {}) {
  if (!hidden) {
    for (const e of [-1, 1]) seg(ctx, 10, e * 3, 20, e * 7 + sway, C.ink, 5), seg(ctx, 10, e * 3, 20, e * 7 + sway, C.cream, 2.2)
    box(ctx, -19, -7.5, 33, 15, C.cream, { stroke: C.ink, line: 3, r: 7.5 })
    for (const e of [-1, 1]) disc(ctx, 20, e * 7 + sway, 4, C.white, 2.2, false), disc(ctx, 21, e * 7 + sway, 1.7, C.ink, 0, false)
  }
  disc(ctx, -5, 0, 12.5, color, 4, false)
  ctx.beginPath()
  for (let u = 0; u < 9; u += 0.4) ctx.lineTo(-5 + Math.cos(u) * u, Math.sin(u) * u)
  ctx.lineWidth = 2.5
  ctx.strokeStyle = C.white
  ctx.stroke()
}

/** A rocket at the origin, its nose up, with the mascot at the porthole; flame is the length of its fire. */
export function rocket(ctx, color, { flame = 0, trim = color, mood = 'happy' } = {}) {
  ctx.lineJoin = 'round'
  ctx.strokeStyle = C.ink
  const shape = (fill, line, paint) => { ctx.beginPath(); paint(); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = line; if (line) ctx.stroke() }
  if (flame) for (const [k, fill, line] of [[1, C.orange, 3], [0.55, C.yellow, 0]]) shape(fill, line, () => { ctx.moveTo(-10 * k, 26); ctx.quadraticCurveTo(-12 * k, 34, 0, 28 + flame * k); ctx.quadraticCurveTo(12 * k, 34, 10 * k, 26) })
  for (const e of [-1, 1]) shape(trim, 3.5, () => { ctx.moveTo(e * 12, 4); ctx.quadraticCurveTo(e * 27, 12, e * 25, 32); ctx.lineTo(e * 11, 25) })
  const body = () => { ctx.moveTo(0, -36); ctx.quadraticCurveTo(18, -16, 14, 26); ctx.lineTo(-14, 26); ctx.quadraticCurveTo(-18, -16, 0, -36) }
  shape(C.white, 4, body)
  shape(trim, 3.5, () => { ctx.moveTo(0, -36); ctx.quadraticCurveTo(9, -27, 11.5, -17); ctx.lineTo(-11.5, -17); ctx.quadraticCurveTo(-9, -27, 0, -36) })
  blob(ctx, 0, 2, 10, color, { mood })
}

/** A duck from the side at the origin, looking right. */
export function duck(ctx, color, { mood = 'happy' } = {}) {
  ctx.beginPath()
  ctx.moveTo(-34, -8)
  ctx.quadraticCurveTo(-30, 22, 0, 22)
  ctx.quadraticCurveTo(26, 22, 22, 0)
  ctx.quadraticCurveTo(-8, 4, -34, -8)
  ctx.lineJoin = 'round'
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 3.5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  box(ctx, 18, -20, 16, 10, C.orange, { stroke: C.ink, line: 2.5, r: 4 })
  blob(ctx, 8, -16, 15, color, { mood })
}

/** An open hand with its fingers up and a white cuff below; `thumb` is the side the thumb is on. */
export function hand(ctx, color, thumb = -1) {
  for (const [w, col] of [[25, C.ink], [17, color]]) {
    const g = (w - 17) / 2
    for (const [x, y, q, r] of [[-20, 0, -31, -42], [-7, -4, -10, -54], [7, -4, 11, -52], [20, 0, 31, -38], [20 * thumb, 22, 47 * thumb, 8]]) seg(ctx, x, y, q, r, col, w)
    box(ctx, -31 - g, -14 - g, 62 + g * 2, 58 + g * 2, col, { r: 22 })
    box(ctx, -19 - g, 34 - g, 38 + g * 2, 34 + g * 2, w > 20 ? C.ink : C.white, { r: 8 })
  }
}

/** A chess knight's head looking right, about 50 tall, with mane, bridle and nostril. */
export function horse(ctx, color) {
  ctx.beginPath()
  for (const [x, y] of [[-14, 22], [-12, 2], [-4, -14], [-2, -24], [6, -17], [16, -8], [22, 4], [16, 10], [6, 4], [10, 22]]) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.lineJoin = 'round'
  ctx.lineWidth = 5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  ctx.fill()
  for (const [w, col] of [[9, C.ink], [5, '#B9794A']]) { ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(-15, -8, -14, 14); ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
  seg(ctx, 9, -13, 13, 9, '#FFD35C', 3)
  disc(ctx, 5, -7, 2.8, C.ink, 0, false)
  disc(ctx, 18, 4, 1.4, C.ink, 0, false)
}

/** A hand from the back with `n` fingers up: the rest stay folded as knuckles. */
export function fingers(ctx, color, n, u = 1) {
  // Thumb last, as people count.
  const all = [[-20, -4, -29, -44], [-7, -8, -10, -56], [7, -8, 10, -54], [20, -4, 30, -40], [-26, 20, -50, 2]].map(([x, y, q, r], i) => [x, y, ...(i < n ? [x + (q - x) * u, y + (r - y) * u] : i === 4 ? [-14, 6] : [x, y - 9])])
  for (const [w, col] of [[25, C.ink], [17, color]]) {
    const g = (w - 17) / 2
    for (const f of all) seg(ctx, ...f, col, w)
    box(ctx, -31 - g, -14 - g, 62 + g * 2, 56 + g * 2, col, { r: 22 })
    box(ctx, -19 - g, 34 - g, 38 + g * 2, 30 + g * 2, w > 20 ? C.ink : C.white, { r: 8 })
  }
  for (const x of [-10, 0, 10]) seg(ctx, x, -6, x, 2, 'rgba(36,33,59,0.3)', 2.5)
  if (n < 5) seg(ctx, -22, 14, -6, 8, 'rgba(36,33,59,0.45)', 3)
}

const CHESSMEN = {
  p: [[-7, 14], [-5, 0], [5, 0], [7, 14]],
  r: [[-10, 14], [-8, -6], [-12, -8], [-12, -20], [-6, -20], [-6, -15], [-3, -15], [-3, -20], [3, -20], [3, -15], [6, -15], [6, -20], [12, -20], [12, -8], [8, -6], [10, 14]],
  b: [[-8, 14], [-5, 3], [-10, -4], [-8, -13], [0, -22], [8, -13], [10, -4], [5, 3], [8, 14]],
  q: [[-10, 14], [-14, -14], [-7, -4], [-6, -19], [0, -6], [6, -19], [7, -4], [14, -14], [10, 14]],
  k: [[-9, 14], [-13, -4], [-10, -10], [-3, -10], [-3, -14], [-7, -14], [-7, -19], [-3, -19], [-3, -23], [3, -23], [3, -19], [7, -19], [7, -14], [3, -14], [3, -10], [10, -10], [13, -4], [9, 14]],
  // The elephant's two tusks and the minister's domed cap, for the older game.
  e: [[-8, 14], [-6, 0], [-13, -16], [-9, -20], [-3, -8], [3, -8], [9, -20], [13, -16], [6, 0], [8, 14]],
  m: [[-9, 14], [-11, -2], [-8, -11], [0, -17], [8, -11], [11, -2], [9, 14]],
}

/** A standing chess piece, about 44 tall round the origin; `t` is its letter (k q r b n p, e and m for the older game). */
export function chessman(ctx, t, color) {
  ctx.save()
  box(ctx, -15, 15, 32, 10, 'rgba(36,33,59,0.3)', { r: 5 })
  if (t === 'n') {
    ctx.translate(-1, -4)
    ctx.scale(0.8, 0.8)
    horse(ctx, color)
    ctx.scale(1.25, 1.25)
    ctx.translate(1, 4)
  } else {
    ctx.beginPath()
    for (const [x, y] of CHESSMEN[t]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 6
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fillStyle = color
    ctx.fill()
    ctx.save()
    ctx.clip()
    box(ctx, 3, -24, 14, 40, 'rgba(36,33,59,0.16)')
    seg(ctx, -5, 9, -4, -3, 'rgba(255,255,255,0.45)', 3)
    ctx.restore()
    if (t === 'p') disc(ctx, 0, -7, 8.5, color, 3)
    if (t === 'q') for (const [x, y] of [[-14, -15], [-6, -20], [6, -20], [14, -15]]) disc(ctx, x, y, 3, C.yellow, 2, false)
    if (t === 'b') { seg(ctx, 1, -9, 6, -14, C.ink, 2.5); disc(ctx, 0, -22, 2.8, C.yellow, 2, false) }
    if (t === 'm') disc(ctx, 0, -18, 3, C.yellow, 2, false)
    if (t === 'q' || t === 'k') seg(ctx, -8, 8, 8, 8, C.yellow, 3.5)
    for (const e of [-1, 1]) disc(ctx, e * 3.4, t === 'p' ? -7 : t === 'b' ? -3 : 1, 1.7, C.ink, 0, false)
  }
  box(ctx, -14, 13, 28, 9, color, { stroke: C.ink, line: 3, r: 4.5 })
  ctx.restore()
}

/** The figure on a court card, about 34 tall round the origin: J a page in a feathered cap, N a rider's horse, Q and K crowned. */
export function court(ctx, who, color) {
  if (who === 'N') {
    ctx.save()
    ctx.scale(0.72, 0.72)
    horse(ctx, color)
    return ctx.restore()
  }
  // Shoulders in a striped coat, the face, and what is on the head.
  ctx.beginPath()
  ctx.moveTo(-15, 19)
  ctx.quadraticCurveTo(-13, 6, 0, 6)
  ctx.quadraticCurveTo(13, 6, 15, 19)
  ctx.closePath()
  ctx.fillStyle = who === 'K' ? '#B23A52' : who === 'Q' ? '#8A5CC9' : '#3E7D5C'
  ctx.fill()
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  seg(ctx, 0, 9, 0, 17, C.yellow, 3)
  // A plain face: the blob's eyes would be all outline at this size.
  disc(ctx, 0, 0, 10.5, color, 2.2, false)
  for (const e of [-1, 1]) {
    disc(ctx, e * 6.5, 3, 1.8, 'rgba(255,255,255,0.45)', 0, false)
    disc(ctx, e * 3.6, 0.5, 1.7, C.ink, 0, false)
  }
  ctx.beginPath()
  ctx.arc(0, 2.5, 3, 0.3, Math.PI - 0.3)
  ctx.lineCap = 'round'
  ctx.lineWidth = 1.7
  ctx.stroke()
  ctx.beginPath()
  const hat = who === 'J' ? [[-11, -5], [-8, -13], [8, -13], [12, -5]] : who === 'Q' ? [[-9, -5], [-11, -16], [-5, -10], [0, -18], [5, -10], [11, -16], [9, -5]] : [[-10, -4], [-10, -16], [-5, -11], [0, -16], [5, -11], [10, -16], [10, -4]]
  for (const [x, y] of hat) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = who === 'J' ? '#4FB4FF' : C.yellow
  ctx.fill()
  ctx.lineWidth = 2.2
  ctx.stroke()
  if (who !== 'J') disc(ctx, 0, -8, 1.8, '#FF6B8A', 0, false)
  else seg(ctx, 7, -12, 13, -19, '#FF6B8A', 3.5)
}

/** The face of a French card w by h, its middle at the origin: rank in the corner, then the suit or the court figure. */
export function frenchFace(ctx, w, h, rank, suit, fill) {
  const size = Math.min(19, w * 0.4)
  label(ctx, rank, -w / 2 + size * (rank.length > 1 ? 0.72 : 0.56), -h / 2 + size * 0.68, size, { fill, outline: null })
  if (!'JQK'.includes(rank)) return label(ctx, suit, w * 0.04, h * 0.13, w * 0.66, { fill, outline: null })
  label(ctx, suit, w / 2 - size * 0.6, -h / 2 + size * 0.66, size * 0.85, { fill, outline: null })
  ctx.save()
  ctx.translate(0, h * 0.15)
  ctx.scale(w / 46, w / 46)
  court(ctx, rank, fill === C.ink ? '#8C9BE8' : '#FF8A95')
  ctx.restore()
}

/** A coin worth v with a milled edge; the small ones are copper. */
export function coin(ctx, x, y, r, v, angle = 0) {
  const gold = v >= 10
  disc(ctx, x, y + r * 0.16, r, gold ? '#C98A1E' : '#8F5530', 3, false)
  disc(ctx, x, y, r, gold ? '#FFC93D' : '#E0A060', 3, false)
  circle(ctx, x, y, r * 0.76)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = gold ? '#D99A1F' : '#A9683A'
  ctx.stroke()
  shine(ctx, x, y, r * 0.9)
  label(ctx, String(v), x, y, r * 0.86, { angle, fill: C.ink, outline: null })
}

const outlined = (ctx, fill, line) => {
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = line
  ctx.strokeStyle = C.ink
  ctx.stroke()
}

/** What a blob of radius r wears, drawn over it with its middle at the origin: cone, gat, band, bobble, chef, straw or bug. */
export function hat(ctx, kind, r) {
  const w = Math.max(1.8, r * 0.12), rim = (y, rx, ry, fill) => { ctx.beginPath(); ctx.ellipse(0, y * r, rx * r, ry * r, 0, 0, Math.PI * 2); outlined(ctx, fill, w) }
  const poly = (pts, fill) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x * r, y * r); ctx.closePath(); outlined(ctx, fill, w) }
  if (kind === 'cone') {
    poly([[-1.15, -0.5], [0, -1.5], [1.15, -0.5]], '#E9C77A')
    for (const x of [-0.5, 0, 0.5]) seg(ctx, 0, -1.4 * r, x * r, -0.56 * r, 'rgba(120,80,30,0.45)', w * 0.7)
  } else if (kind === 'gat') {
    rim(-0.62, 1.2, 0.24, '#3B3654')
    poly([[-0.45, -0.66], [-0.36, -1.42], [0.36, -1.42], [0.45, -0.66]], '#3B3654')
    seg(ctx, -0.4 * r, -0.82 * r, 0.4 * r, -0.82 * r, C.yellow, w)
  } else if (kind === 'band') {
    for (const k of [-0.25, 0.15]) poly([[0.8, -0.5], [1.5, -0.7 + k], [1.4, -0.42 + k]], '#FFFDF4')
    box(ctx, -r * 0.93, -r * 0.68, r * 1.86, r * 0.3, '#FFFDF4', { stroke: C.ink, line: w, r: r * 0.12 })
    disc(ctx, 0, -r * 0.53, r * 0.12, '#FFC93D', 0, false)
  } else if (kind === 'bobble') {
    ctx.beginPath()
    ctx.arc(0, -r * 0.42, r * 0.86, Math.PI, 0)
    ctx.closePath()
    outlined(ctx, '#FFD75E', w)
    for (const x of [-0.42, 0, 0.42]) seg(ctx, x * r, -0.55 * r, x * r * 0.7, -1.05 * r, 'rgba(180,110,20,0.5)', w)
    box(ctx, -r, -r * 0.62, r * 2, r * 0.32, C.white, { stroke: C.ink, line: w, r: r * 0.15 })
    disc(ctx, 0, -r * 1.36, r * 0.28, C.white, w, false)
  } else if (kind === 'chef') {
    for (const [x, y] of [[-0.42, -1.2], [0.42, -1.2], [0, -1.4]]) disc(ctx, x * r, y * r, r * 0.42, C.white, w, false)
    box(ctx, -r * 0.6, -r * 1.15, r * 1.2, r * 0.6, C.white, { stroke: C.ink, line: w, r: r * 0.1 })
    box(ctx, -r * 0.5, -r * 1.3, r, r * 0.35, C.white)
  } else if (kind === 'straw') {
    rim(-0.58, 1.2, 0.3, '#F2D27A')
    ctx.beginPath()
    ctx.arc(0, -r * 0.66, r * 0.58, Math.PI, 0)
    ctx.closePath()
    outlined(ctx, '#F2D27A', w)
    box(ctx, -r * 0.58, -r * 0.86, r * 1.16, r * 0.2, '#E8415C')
  } else if (kind === 'bug') for (const e of [-1, 1]) {
    seg(ctx, e * r * 0.3, -r * 0.88, e * r * 0.5, -r * 1.4, C.ink, w)
    disc(ctx, e * r * 0.5, -r * 1.42, r * 0.14, C.ink, 0, false)
    for (const y of [-0.15, 0.3, 0.7]) seg(ctx, e * r * Math.sqrt(1 - y * y), y * r, e * r * 1.4, (y + 0.18) * r, C.ink, w)
    for (const [x, y] of [[0.68, -0.42], [0.74, 0.5]]) disc(ctx, e * x * r, y * r, r * 0.13, C.ink, 0, false)
  }
}

/** A tree seen from above: a ring of leaves, a lighter crown, its shadow on the ground. */
export function treetop(ctx, x, y, r) {
  disc(ctx, x + r * 0.16, y + r * 0.34, r, 'rgba(20,40,40,0.28)', 0, false)
  for (let k = 0; k < 7; k++) disc(ctx, x + Math.cos(k * 0.9) * r * 0.62, y + Math.sin(k * 0.9) * r * 0.62, r * 0.48, '#3F8F4E', Math.max(2, r * 0.12), false)
  disc(ctx, x, y, r * 0.74, '#57AE62', 0, false)
  for (const [u, v] of [[-0.3, -0.23], [0.27, -0.35], [0.12, 0.3]]) disc(ctx, x + u * r, y + v * r, r * 0.15, '#7CCB7F', 0, false)
}

/** A lily pad with its notch turned by `k`; every other one has a flower on it. */
export function lilypad(ctx, x, y, r, k) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.arc(x, y, r, 0.4 + k, Math.PI * 2 - 0.3 + k)
  ctx.closePath()
  ctx.fillStyle = '#5DBB63'
  ctx.fill()
  ctx.lineWidth = 2.5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  if (k % 2) for (let n = 0; n < 5; n++) disc(ctx, x + Math.cos(n * 1.257) * r * 0.3, y + Math.sin(n * 1.257) * r * 0.3, r * 0.26, n ? '#FFD0E4' : '#FFE3EF', 0, false)
}

export const FANS = ['#FF8FA8', '#FFC93D', '#7BD88F', '#6CC3F0', '#C9A3F5', '#FF9F6B']
/** Spectators at the given spots, bobbing up and down; `glad` (0 to 1) says how wildly. */
export function fans(ctx, spots, time, glad = 0.25, r = 9.5) {
  spots.forEach(([x, y], k) => {
    const v = y - Math.abs(Math.sin(time * 6 + k * 1.7)) * 5 * glad
    disc(ctx, x, v, r, FANS[(k * 5 + Math.floor(k / 7)) % 6], 2.5, false)
    for (const e of [-0.32, 0.32]) disc(ctx, x + e * r, v - r * 0.1, r * 0.16, C.ink, 0, false)
  })
}

/** A snowy fir standing at (x, y), `r` being half its width. */
export function fir(ctx, x, y, r) {
  ctx.beginPath()
  ctx.ellipse(x, y + r * 0.35, r, r * 0.35, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(60,90,130,0.25)'
  ctx.fill()
  seg(ctx, x, y, x, y + r * 0.3, C.ink, r * 0.55)
  ctx.lineJoin = 'round'
  for (const [w, h, fill] of [[1, 0, '#2F8A55'], [0.8, 0.62, '#3FA063'], [0.58, 1.2, '#57B86A']]) {
    ctx.beginPath()
    ctx.moveTo(x - r * w, y - r * h)
    ctx.lineTo(x, y - r * (h + 1.25))
    ctx.lineTo(x + r * w, y - r * h)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
  disc(ctx, x, y - r * 2.4, r * 0.22, '#FFFFFF', 0, false)
}

/** The lawn inside a closed track: mown in stripes, with trees wherever they stand `clear` of the middle of the road. */
export function infield(ctx, pts, clear) {
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x), top = Math.min(...ys), left = Math.min(...xs), w = Math.max(...xs) - left, h = Math.max(...ys) - top
  ctx.save()
  ctx.beginPath()
  for (const p of pts) ctx.lineTo(p.x, p.y)
  ctx.closePath()
  ctx.clip()
  for (let k = 0; k * 32 < h; k++) box(ctx, left, top + k * 32, w, 33, k % 2 ? '#86CC62' : '#93D670')
  ctx.restore()
  const inside = (x, y) => pts.reduce((on, p, i) => { const q = pts.at(i - 1); return (p.y > y) !== (q.y > y) && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x ? !on : on }, false)
  for (let r = 0, k = 0; r * 44 < h; r++) for (let c = 0; c * 44 < w; c++, k++) {
    const x = left + c * 44 + ((k * 29) % 17) + (r % 2) * 20, y = top + r * 44 + ((k * 41) % 19), size = 12 + ((k * 7) % 6)
    if (k % 3 !== 2 && inside(x, y) && pts.every(p => Math.hypot(p.x - x, p.y - y) > clear + size)) treetop(ctx, x, y, size)
  }
}

/** Sky, sun, clouds and rolling hills from `top` down to `base`, sliding by at their own pace as `shift` grows. */
export function scenery(ctx, left, right, top, base, shift, sun = true) {
  const far = right - left + 80
  box(ctx, left, top - 6, right - left, base - top + 6, '#A9DDF7')
  if (sun) disc(ctx, right - 62, top + 62, 22, '#FFE27A', 0, false)
  for (let k = 0; k < 5; k++) {
    const u = ((((k * 137 - shift * 0.08) % far) + far) % far) + left - 40, v = top + 44 + ((k * 67) % 120)
    for (const [a, b, r] of [[-17, 3, 11], [0, -5, 16], [18, 3, 12]]) disc(ctx, u + a, v + b, r, '#FFFFFF', 0, false)
    box(ctx, u - 27, v + 2, 56, 12, '#FFFFFF', { r: 6 })
  }
  for (const [slow, up, high, len, color] of [[0.09, 88, 34, 95, '#C3E9C0'], [0.2, 48, 24, 70, '#9BD98A'], [0.45, 28, 14, 40, '#7CC96C']]) {
    ctx.beginPath()
    ctx.moveTo(left, base)
    for (let u = left; u <= right; u += 10) ctx.lineTo(u, base - up - Math.sin((u + shift * slow) / len) * high)
    ctx.lineTo(right, base)
    ctx.fillStyle = color
    ctx.fill()
  }
}
