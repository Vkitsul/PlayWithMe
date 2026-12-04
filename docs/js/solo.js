// Base for the games played alone: the whole screen faces one player, held upright, and a run ends with a score
// instead of a winner. Games use plain screen coordinates; `this.field` is the safe area.

import { Scene, BLUE, SCENERY } from './engine.js'
import { C, box, circle, label } from './draw.js'

/** How a score reads: points go up, the rest (seconds, moves, pegs left) are better when lower. */
export const UNITS = { pts: 'points', time: 'time', moves: 'moves', left: 'left' }
export const lowerIsBetter = unit => unit !== 'pts'
export function formatScore(v, unit) {
  if (v === null || v === undefined) return '–'
  if (unit === 'time') return `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`
  if (unit === 'moves') return `${v} move${v === 1 ? '' : 's'}`
  if (unit === 'left') return `${v} left`
  return String(v)
}

const art = {}

export class Solo extends Scene {
  get solo() { return true }
  /** Puzzles start at once; action games turn the countdown back on. */
  get countdown() { return false }
  get coinToss() { return false }
  get sparks() { return false }
  /** What the score counts (see UNITS). */
  get unit() { return 'pts' }

  /** Seconds since the run began. */
  get elapsed() { return this.t0 === undefined ? 0 : (this.stopped ?? this.time) - this.t0 }

  /** The clock as m:ss. */
  get clock() { return formatScore(this.elapsed, 'time') }

  runCountdown() {
    super.runCountdown()
    this.after(2.4, () => (this.t0 = this.time))
  }

  begin() { this.t0 = this.time }

  /** Ends the run with a score, or with null when it failed. */
  finish(score) {
    this.stopped ??= this.time
    super.finish(score)
  }

  /** Big text that pops in at a screen point (the middle by default). */
  pop(str, o = {}) {
    super.pop(str, { ...o, players: [BLUE], at: o.at ?? { x: this.W / 2, y: this.H } })
  }

  say(str, x, y, o = {}) {
    this.pop(str, { ...o, at: this.lp(x, y, BLUE) })
  }

  /** The bar across the top: the score in the middle, the best so far on the left. */
  drawHud(ctx, value, { title = 'SCORE', best = this.best, extra = null } = {}) {
    const f = this.field, y = f.y + 24
    const text = typeof value === 'string' ? value : String(value)
    ctx.font = `900 26px ${'ui-rounded, system-ui, sans-serif'}`
    const w = Math.max(96, ctx.measureText(text).width + 40)
    box(ctx, this.w / 2 - w / 2, y - 18, w, 44, C.ink, { r: 22 })
    box(ctx, this.w / 2 - w / 2, y - 22, w, 44, C.cream, { stroke: C.ink, line: 3, r: 22 })
    label(ctx, title, this.w / 2, y - 27, 11, { fill: C.yellow })
    label(ctx, text, this.w / 2, y + 1, 26, { fill: C.ink, outline: null, scale: this.hudBump ?? 1 })
    if (best !== undefined && best !== null) {
      box(ctx, f.x + 2, y - 15, 74, 34, 'rgba(36,33,59,0.72)', { r: 17 })
      label(ctx, 'BEST', f.x + 39, y - 5, 10, { fill: C.yellow, outline: null })
      label(ctx, formatScore(best, this.unit), f.x + 39, y + 8, 15, { outline: null })
    }
    if (extra) {
      box(ctx, f.x + f.w - 120, y - 15, 74, 34, 'rgba(36,33,59,0.72)', { r: 17 })
      label(ctx, extra[0], f.x + f.w - 83, y - 5, 10, { fill: C.yellow, outline: null })
      label(ctx, extra[1], f.x + f.w - 83, y + 8, 15, { outline: null })
    }
  }

  /** Room below the HUD for the game itself. */
  get area() {
    const f = this.field, top = f.y + 62
    return { x: f.x, y: top, w: f.w, h: f.y + f.h - top }
  }

  /** One of the illustrated grounds or tables, upright and filling the screen, its border along the bottom. */
  backdrop(ctx, theme, kind = 'grounds') {
    const { w, h } = this, s = Math.max(w, h)
    ctx.fillStyle = SCENERY[kind][theme]
    ctx.fillRect(0, 0, w, h)
    const img = (art[theme] ??= Object.assign(new Image(), { src: `img/${kind}/${theme}.webp` }))
    if (!img.complete) img.addEventListener('load', () => this.paintBackground(), { once: true })
    if (img.naturalWidth) ctx.drawImage(img, (w - s) / 2, h - s, s, s)
  }

  /** Makes the HUD number bounce. */
  bumpHud() { this.bump(this, 'hudBump', 1.35) }
}

/** A chunky toy tile: dark base, colored top with an ink outline and a highlight along the top. */
export function tile(ctx, x, y, w, h, fill, { r = 8, depth = 4, line = 3, light = 'rgba(255,255,255,0.4)' } = {}) {
  box(ctx, x, y + depth, w, h, C.ink, { r })
  box(ctx, x, y, w, h, fill, { stroke: C.ink, line, r })
  if (light) box(ctx, x + w * 0.14, y + h * 0.1, w * 0.72, Math.max(2, h * 0.13), light, { r: h * 0.07 })
}

/** A little face: two eyes and a smile (or an O when surprised), `s` is its size. */
export function face(ctx, x, y, s, { mood = 'happy', blink = false } = {}) {
  ctx.save()
  ctx.translate(x, y)
  for (const k of [-1, 1]) {
    circle(ctx, k * s * 0.32, -s * 0.08, s * 0.17)
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.lineWidth = Math.max(1.2, s * 0.06)
    ctx.strokeStyle = C.ink
    ctx.stroke()
    if (!blink) {
      circle(ctx, k * s * 0.3, -s * 0.05, s * 0.09)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    circle(ctx, k * s * 0.55, s * 0.18, s * 0.09)
    ctx.fillStyle = 'rgba(255,90,120,0.45)'
    ctx.fill()
  }
  ctx.beginPath()
  if (mood === 'wow') ctx.ellipse(0, s * 0.22, s * 0.09, s * 0.12, 0, 0, Math.PI * 2)
  else if (mood === 'sad') ctx.arc(0, s * 0.36, s * 0.14, Math.PI * 1.2, Math.PI * 1.8)
  else ctx.arc(0, s * 0.1, s * 0.15, Math.PI * 0.2, Math.PI * 0.8)
  ctx.lineWidth = Math.max(1.2, s * 0.07)
  ctx.lineCap = 'round'
  ctx.strokeStyle = C.ink
  if (mood === 'wow') {
    ctx.fillStyle = C.ink
    ctx.fill()
  } else ctx.stroke()
  ctx.restore()
}

/** A seeded random generator, so a level can be rebuilt. */
export function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

export const shuffle = (a, r = Math.random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
