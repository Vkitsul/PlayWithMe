// Fireworks: rockets shoot up into the night. Tap one to burst it: right at the top of its climb is worth triple. A
// burst sets off any rocket close by, and chains score more. Five rockets fall back unburst and the show ends.

import { buzz, sfx } from '../engine.js'
import { C, circle, disc, label, seg } from '../draw.js'
import { Solo } from '../solo.js'

const LIVES = 5, G = 420, BLAST = 78, COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF9EC4']

/** Points for bursting a rocket rising (or falling) at vy: triple near the top of its climb. */
export const value = vy => (Math.abs(vy) < 90 ? 3 : 1)

export class Fireworks extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap a rocket at the top of its climb · chains score more' }

  build() {
    this.rockets = []
    this.embers = []
    this.score = 0
    this.lives = LIVES
    this.nextAt = 0
    this.dead = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'festival') }

  launch() {
    const a = this.area, top = a.y + 60 + Math.random() * a.h * 0.3, rise = a.y + a.h - top
    this.rockets.push({ x: a.x + 40 + Math.random() * (a.w - 80), y: a.y + a.h, vx: (Math.random() - 0.5) * 50, vy: -Math.sqrt(2 * G * rise), color: COLORS[Math.floor(Math.random() * COLORS.length)] })
    sfx('shoot')
  }

  touchDown(id, x, y) {
    if (!this.live || this.dead) return
    let best = null
    for (const r of this.rockets) {
      const d = Math.hypot(r.x - x, r.y - y)
      if (d < 46 && (!best || d < best.d)) best = { r, d }
    }
    if (!best) return
    // The burst spreads to every rocket within reach, and from those on.
    const chain = [best.r]
    for (let i = 0; i < chain.length; i++) for (const o of this.rockets) if (!chain.includes(o) && Math.hypot(o.x - chain[i].x, o.y - chain[i].y) < BLAST) chain.push(o)
    let gain = 0
    for (const r of chain) {
      gain += value(r.vy)
      this.burst(r)
    }
    gain *= chain.length
    this.rockets = this.rockets.filter(r => !chain.includes(r))
    this.score += gain
    this.bumpHud()
    this.say(chain.length > 1 ? `Chain ×${chain.length}! +${gain}` : value(best.r.vy) > 1 ? `Perfect! +${gain}` : `+${gain}`, best.r.x, best.r.y - 40, { size: chain.length > 1 ? 28 : 22, color: C.yellow, hold: 0.2 })
    sfx(chain.length > 1 ? 'cheer' : 'pop')
    buzz(10 + chain.length * 4)
  }

  burst(r) {
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, v = 120 + Math.random() * 60
      this.embers.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: r.color, t0: this.time })
    }
  }

  tick(dt) {
    if (this.dead) return
    const a = this.area
    if (this.time >= this.nextAt) {
      this.launch()
      const pace = Math.max(0.45, 1.3 - this.elapsed * 0.012)
      this.nextAt = this.time + pace * (0.6 + Math.random() * 0.8)
    }
    for (const r of this.rockets) {
      r.vy += G * dt
      r.x += r.vx * dt
      r.y += r.vy * dt
    }
    const fell = this.rockets.filter(r => r.vy > 0 && r.y > a.y + a.h)
    this.rockets = this.rockets.filter(r => !fell.includes(r))
    for (const r of fell) {
      this.lives--
      sfx('splat')
      buzz(20)
      if (this.lives <= 0) {
        this.dead = true
        this.stopped = this.time
        this.say('Show over', this.w / 2, this.h / 2, { size: 38, hold: 0.6 })
        this.after(1.4, () => this.finish(this.score))
        break
      }
    }
    for (const s of this.embers) {
      s.vy += 120 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= Math.exp(-1.5 * dt)
    }
    this.embers = this.embers.filter(s => this.time - s.t0 < 1.1)
  }

  draw(ctx) {
    const t = this.time
    for (const s of this.embers) {
      const k = (t - s.t0) / 1.1
      ctx.globalAlpha = 1 - k
      disc(ctx, s.x, s.y, 4 * (1 - k * 0.5), s.color, 0, false)
      ctx.globalAlpha = 1
    }
    for (const r of this.rockets) {
      // A glow ring that brightens as the rocket nears the top.
      const near = Math.max(0, 1 - Math.abs(r.vy) / 260)
      if (near > 0) {
        circle(ctx, r.x, r.y, 18 + near * 10)
        ctx.fillStyle = `rgba(255,240,170,${near * 0.35})`
        ctx.fill()
      }
      seg(ctx, r.x, r.y + 10, r.x - r.vx * 0.05, r.y + 10 - r.vy * 0.06, 'rgba(255,220,150,0.7)', 4)
      disc(ctx, r.x, r.y, 9, r.color, 3, false)
      disc(ctx, r.x, r.y - 9, 5, C.white, 2, false)
    }
    for (let k = 0; k < LIVES; k++) label(ctx, '♥', this.w / 2 + (k - 2) * 26, this.area.y + 14, 22, { fill: k < this.lives ? '#FF5A6B' : 'rgba(255,255,255,0.25)', outline: k < this.lives ? C.ink : null })
    this.drawHud(ctx, this.score)
  }
}
