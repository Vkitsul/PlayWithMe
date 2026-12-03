// Base for every mini-game. The screen is split at the middle: Blue owns the bottom half, Red the top.
//
// Each half has *local* coordinates as seen by its owner: x from their left, y from their end of the
// field towards the middle (y grows towards the center line). Games describe one half in local terms
// and `sp` mirrors it for Red. Canvas coordinates are y-down.

import { World } from './physics.js'
import { disposeScene } from './three-kit.js'
import { C, PLAYER_COLOR, box, label, wrapLines } from './draw.js'
import { sfx } from './sound.js'
import { store } from './store.js'

export { sfx }

export const BLUE = 0, RED = 1, PLAYERS = [BLUE, RED]
export const other = pl => 1 - pl
export const leader = s => (s[0] === s[1] ? null : s[0] > s[1] ? BLUE : RED)

/** A physical bump: vibration where the browser has it (not iOS Safari), plus a sound as strong as it is long. */
export function buzz(ms = 15) {
  if (store.vibration) navigator.vibrate?.(ms)
  sfx(ms <= 8 ? 'tick' : ms <= 18 ? 'tap' : ms <= 35 ? 'hit' : 'big')
}

const easeOut = k => 1 - (1 - k) * (1 - k)
const clamp01 = k => Math.max(0, Math.min(1, k))

export class Scene {
  get hint() { return '' }
  /** Turn-based games start at once instead of counting down. */
  get countdown() { return true }

  /** Lays out the field and builds the game. Called once by the host. */
  start(w, h, insets, dpr) {
    this.w = w
    this.h = h
    const edge = Math.max(insets.top, insets.bottom, 24) + 8
    // Symmetric field so neither player gets a bigger half.
    this.field = { x: 12, y: edge, w: w - 24, h: h - 2 * edge }
    this.W = this.field.w
    this.H = this.field.h / 2
    this.midY = edge + this.H
    this.world = new World()
    this.time = 0
    this.live = false
    this.over = false
    this.timers = []
    this.tweens = []
    this.fx = []
    this.owner = new Map()
    this.hintAlpha = 1
    this.shakeAmp = 0
    this.onFinish = null
    this.dpr = dpr
    this.build()
    this.paintBackground()
    if (this.countdown) this.runCountdown()
    else {
      this.live = true
      this.begin()
      this.after(2.8, () => this.tween(this, 'hintAlpha', 0, 0.4))
    }
  }

  /** Renders `drawStatic` once into an offscreen canvas; call again when the scenery changes. */
  paintBackground() {
    const { w, h, dpr } = this
    this.bg = document.createElement('canvas')
    this.bg.width = Math.round(w * dpr)
    this.bg.height = Math.round(h * dpr)
    const ctx = this.bg.getContext('2d')
    ctx.scale(dpr, dpr)
    ctx.fillStyle = C.ink
    ctx.fillRect(0, 0, w, h)
    this.drawStatic(ctx)
    // Soft light in the middle and darker corners, so flat fields look lit.
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.15, w / 2, h / 2, h * 0.62)
    g.addColorStop(0, 'rgba(255,255,255,0.07)')
    g.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(36,33,59,0.2)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }

  // Hooks for games.
  build() {}
  /** Frees 3D resources when the game is left. */
  dispose() {
    if (this.v3) disposeScene(this.v3.scene)
  }
  drawStatic(ctx) {}
  draw(ctx) {}
  begin() {}
  tick(dt) {}
  touchDown(id, x, y, pl, t) {}
  touchMove(id, x, y, pl, t) {}
  touchUp(id, x, y, pl, t) {}

  // MARK: Halves

  sp(lx, ly, pl) {
    const f = this.field
    return pl === BLUE ? { x: f.x + lx, y: f.y + f.h - ly } : { x: f.x + f.w - lx, y: f.y + ly }
  }

  lp(x, y, pl) {
    const f = this.field
    return pl === BLUE ? { x: x - f.x, y: f.y + f.h - y } : { x: f.x + f.w - x, y: y - f.y }
  }

  sv(vx, vy, pl) {
    return pl === BLUE ? { x: vx, y: -vy } : { x: -vx, y: vy }
  }

  angle(pl) { return pl === BLUE ? 0 : Math.PI }

  /** Runs `paint` with the context mapped to the player's local coordinates. Mirrored: shapes only, no text. */
  local(ctx, pl, paint) {
    const f = this.field
    ctx.save()
    if (pl === BLUE) {
      ctx.translate(f.x, f.y + f.h)
      ctx.scale(1, -1)
    } else {
      ctx.translate(f.x + f.w, f.y)
      ctx.scale(-1, 1)
    }
    paint()
    ctx.restore()
  }

  /** Static wall between two local points. */
  wall(ax, ay, bx, by, pl, cat) {
    const a = this.sp(ax, ay, pl), b = this.sp(bx, by, pl)
    return this.world.seg(a.x, a.y, b.x, b.y, cat)
  }

  // MARK: Time

  after(seconds, fn) { this.timers.push({ at: this.time + seconds, fn }) }

  tween(obj, key, to, dur, ease = easeOut) {
    this.tweens = this.tweens.filter(t => !(t.obj === obj && t.key === key))
    this.tweens.push({ obj, key, from: obj[key], to, t0: this.time, dur, ease })
  }

  /** Quick grow-and-settle, e.g. a score that just changed. */
  bump(obj, key = 'scale', peak = 1.4) {
    obj[key] = peak
    this.tween(obj, key, 1, 0.25)
  }

  frame(dt) {
    this.time += dt
    const due = this.timers.filter(t => t.at <= this.time)
    this.timers = this.timers.filter(t => t.at > this.time)
    due.forEach(t => t.fn())
    this.tweens = this.tweens.filter(t => {
      const k = clamp01((this.time - t.t0) / t.dur)
      t.obj[t.key] = t.from + (t.to - t.from) * t.ease(k)
      return k < 1
    })
    this.world.step(dt)
    if (this.live) this.tick(dt)
  }

  /** Shakes the whole picture for a moment, e.g. on a goal or an explosion. */
  shake(strength) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.shakeAmp = Math.max(this.shakeAmp, strength)
  }

  render(ctx) {
    if (this.shakeAmp > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shakeAmp, (Math.random() - 0.5) * this.shakeAmp)
      this.shakeAmp *= 0.88
    } else this.shakeAmp = 0
    ctx.drawImage(this.bg, 0, 0, this.w, this.h)
    this.draw(ctx)
    this.fx = this.fx.filter(f => this.time - f.t0 < f.dur)
    for (const f of this.fx) f.draw(ctx, this.time - f.t0)
    if (this.hintAlpha > 0 && this.hint) this.drawHints(ctx)
  }

  // MARK: Flow

  finish(winner) {
    if (this.over) return
    this.over = true
    this.live = false
    if (store.vibration) navigator.vibrate?.(60)
    this.shake(8)
    sfx(winner === null ? 'go' : 'win')
    this.after(1.2, () => this.onFinish?.(winner))
  }

  runCountdown() {
    ;['3', '2', '1'].forEach((word, i) => this.after(0.3 + i * 0.7, () => {
      this.pop(word, { size: 64, hold: 0.35 })
      sfx('count')
    }))
    this.after(2.4, () => {
      this.pop('GO!', { size: 72, color: C.yellow, hold: 0.3 })
      sfx('go')
      this.tween(this, 'hintAlpha', 0, 0.3)
      this.live = true
      this.begin()
    })
  }

  drawHints(ctx) {
    const size = 19
    const lines = wrapLines(ctx, this.hint, size, this.W - 70)
    const lh = size * 1.25
    const width = Math.max(...lines.map(l => ctx.measureText(l).width)) + 34
    const height = lines.length * lh + 20
    for (const pl of PLAYERS) {
      const c = this.sp(this.W / 2, this.H * 0.22, pl)
      ctx.save()
      ctx.globalAlpha = this.hintAlpha
      ctx.translate(c.x, c.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -width / 2, -height / 2, width, height, 'rgba(36,33,59,0.75)', { r: 16 })
      lines.forEach((l, i) => label(ctx, l, 0, (i - (lines.length - 1) / 2) * lh, size))
      ctx.restore()
    }
  }

  // MARK: Touches, routed to whoever's half the finger landed in

  pointerDown(id, x, y, t) {
    const pl = y > this.midY ? BLUE : RED
    this.owner.set(id, pl)
    if (this.live) this.touchDown(id, x, y, pl, t)
  }

  pointerMove(id, x, y, t) {
    const pl = this.owner.get(id)
    if (pl !== undefined && this.live) this.touchMove(id, x, y, pl, t)
  }

  pointerUp(id, x, y, t) {
    const pl = this.owner.get(id)
    this.owner.delete(id)
    if (pl !== undefined && this.live) this.touchUp(id, x, y, pl, t)
  }

  /** A chunky pill button centered on a local point, facing the player. */
  button(ctx, text, local, pl, fill, w = 150) {
    const p = this.sp(local.x, local.y, pl)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    box(ctx, -w / 2, -20, w, 40, C.ink, { r: 20 })
    box(ctx, -w / 2, -23, w, 40, fill, { stroke: C.ink, line: 3, r: 20 })
    label(ctx, text, 0, -3, 19, { fill: C.ink, outline: null })
    ctx.restore()
  }

  /** "mine : theirs" in each half at local height `ly`, each number in its player's color. */
  drawScore(ctx, scores, ly, size = 30) {
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      const parts = [[String(scores[pl]), -size * 0.85, PLAYER_COLOR[pl]], [':', 0, C.white], [String(scores[other(pl)]), size * 0.85, PLAYER_COLOR[other(pl)]]]
      for (const [text, dx, fill] of parts) {
        const p = this.sp(this.W / 2 + dx, ly, pl)
        label(ctx, text, p.x, p.y, size, { fill, angle })
      }
    }
  }

  /** Pulsing bar along the screen edge of the player whose turn it is. */
  drawTurnBar(ctx, turn) {
    for (const pl of PLAYERS) {
      const mine = pl === turn && !this.over
      this.local(ctx, pl, () => {
        ctx.globalAlpha = mine ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
        box(ctx, this.W * 0.25, -this.field.y + 6, this.W * 0.5, 8, PLAYER_COLOR[pl], { r: 4 })
        ctx.globalAlpha = 1
      })
    }
  }

  /** "Your turn" / "Waiting…" in each half at local height `ly`. */
  drawTurnText(ctx, turn, ly, yours = 'Your turn') {
    if (this.over) return
    for (const pl of PLAYERS) {
      const mine = pl === turn, p = this.sp(this.W / 2, ly, pl)
      label(ctx, mine ? yours : 'Waiting…', p.x, p.y, 22,
        { angle: this.angle(pl), fill: mine ? C.white : 'rgba(255,255,255,0.45)', outline: mine ? C.ink : null })
    }
  }

  // MARK: Effects

  /** Big text that pops in, in the middle of each listed half (both by default). `at` is local. */
  pop(str, { players = PLAYERS, at = null, size = 46, color = C.white, hold = 0.6 } = {}) {
    for (const pl of players) {
      const p = at ? this.sp(at.x, at.y, pl) : this.sp(this.W / 2, this.H / 2, pl)
      const angle = this.angle(pl)
      const dur = 0.24 + hold + 0.25
      this.fx.push({
        t0: this.time,
        dur,
        draw: (ctx, t) => {
          let scale = 1, alpha = 1
          if (t < 0.14) scale = 0.3 + 0.85 * easeOut(t / 0.14)
          else if (t < 0.24) scale = 1.15 - 0.15 * ((t - 0.14) / 0.1)
          else if (t > 0.24 + hold) {
            const k = (t - 0.24 - hold) / 0.25
            scale = 1 + 0.3 * k
            alpha = 1 - k
          }
          label(ctx, str, p.x, p.y, size, { fill: color, angle, alpha, scale })
        },
      })
    }
  }

  confetti(x, y, colors, count = 26) {
    if (count >= 30) this.shake(7)
    sfx('cheer')
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 100
      const spin = (Math.random() - 0.5) * 16, rot0 = Math.random() * Math.PI
      const color = colors[i % colors.length]
      this.fx.push({
        t0: this.time,
        dur: 0.9,
        draw: (ctx, t) => {
          const k = easeOut(t / 0.9)
          ctx.save()
          ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.3
          ctx.translate(x + Math.cos(a) * dist * k, y + Math.sin(a) * dist * k)
          ctx.rotate(rot0 + spin * t)
          // Fluttering paper: ribbons, dots and stars.
          ctx.scale(1, Math.abs(Math.cos(t * 9 + i)) * 0.8 + 0.2)
          ctx.beginPath()
          if (i % 3 === 0) ctx.rect(-5, -3, 10, 6)
          else if (i % 3 === 1) ctx.arc(0, 0, 4, 0, Math.PI * 2)
          else for (let s = 0; s < 10; s++) ctx.lineTo(Math.cos(s * Math.PI / 5) * (s % 2 ? 3 : 7), Math.sin(s * Math.PI / 5) * (s % 2 ? 3 : 7))
          ctx.closePath()
          ctx.fillStyle = color
          ctx.fill()
          ctx.strokeStyle = C.ink
          ctx.lineWidth = 1.2
          ctx.stroke()
          ctx.restore()
        },
      })
    }
  }
}

/** Finger speed over the last tenth of a second, for flick controls. Times in seconds. */
export class Flick {
  constructor() { this.samples = [] }
  reset() { this.samples = [] }
  add(p, t) {
    this.samples.push({ p, t })
    this.samples = this.samples.filter(s => t - s.t <= 0.1)
  }
  get velocity() {
    const a = this.samples[0], b = this.samples[this.samples.length - 1]
    if (!a || b.t <= a.t) return { x: 0, y: 0 }
    return { x: (b.p.x - a.p.x) / (b.t - a.t), y: (b.p.y - a.p.y) / (b.t - a.t) }
  }
}
