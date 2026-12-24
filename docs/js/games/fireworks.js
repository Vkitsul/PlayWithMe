// Fireworks: rockets shoot up into the night. Tap one to burst it: right at the top of its climb is worth triple. A
// burst sets off any rocket close by, and chains score more. Five rockets fall back unburst and the show ends.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, label, seg } from '../draw.js'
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
    // Four shells: a round one, a double ring, a star and a slow golden willow.
    const kind = COLORS.indexOf(r.color) % 4, many = 34, second = COLORS[(COLORS.indexOf(r.color) + 2) % COLORS.length]
    for (let k = 0; k < many; k++) {
      const a = (k / many) * Math.PI * 2 + 0.05, v = [70 + Math.random() * 190, k % 2 ? 250 : 130, 130 + 130 * Math.abs(((k / many) * 5 * 2) % 2 - 1), 90 + Math.random() * 130][kind]
      this.embers.push({ x: r.x, y: r.y, vx: Math.cos(a) * v * 1.4 + r.vx, vy: Math.sin(a) * v * 1.4 + r.vy * 0.3, color: kind === 3 ? '#FFD98A' : kind === 1 && k % 2 ? second : r.color, life: kind === 3 ? 1.7 : 1.15, t0: this.time })
    }
    this.flashes = [...(this.flashes ?? []).slice(-7), { x: r.x, y: r.y, t: this.time, color: r.color }]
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
      const air = Math.exp(-2.4 * dt)
      s.vx *= air
      s.vy *= air
    }
    this.embers = this.embers.filter(s => this.time - s.t0 < s.life)
  }

  draw(ctx) {
    const t = this.time
    for (const f of this.flashes ?? []) {
      const k = (t - f.t) / 0.5
      if (k >= 1) continue
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 150)
      g.addColorStop(0, `rgba(255,250,220,${(1 - k) * 0.75})`)
      g.addColorStop(1, 'rgba(255,220,160,0)')
      ctx.fillStyle = g
      ctx.fillRect(f.x - 150, f.y - 150, 300, 300)
    }
    // Sparks trail behind and twinkle before they go out.
    ctx.save()
    for (const s of this.embers) {
      const k = (t - s.t0) / s.life
      ctx.globalAlpha = (1 - k) * (k > 0.6 ? 0.55 + 0.45 * Math.sin(t * 40 + s.vx) : 1)
      seg(ctx, s.x, s.y, s.x - s.vx * 0.16, s.y - s.vy * 0.16, s.color, 5 * (1 - k * 0.5))
      disc(ctx, s.x, s.y, 2 * (1 - k * 0.5), '#FFFFFF', 0, false)
    }
    ctx.restore()
    for (const r of this.rockets) {
      // A glow ring that brightens as the rocket nears the top.
      const near = Math.max(0, 1 - Math.abs(r.vy) / 260)
      if (near > 0) {
        circle(ctx, r.x, r.y, 18 + near * 10)
        ctx.fillStyle = `rgba(255,240,170,${near * 0.35})`
        ctx.fill()
      }
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.rotate(Math.atan2(r.vx, Math.max(60, -r.vy)) + (r.vy > 0 ? Math.min(2.6, r.vy / 90) * (Math.sign(r.vx) || 1) : 0))
      if (r.vy < 0) for (let k = 0; k < 5; k++) disc(ctx, Math.sin(t * 30 + k * 2) * 2.5, 17 + k * 7, 5 - k * 0.8, ['#FFF3B0', '#FFD35C', '#FF9A3D', '#FF7A4D', '#C9604D'][k], 0, false)
      seg(ctx, 5, -2, 5, 24, C.ink, 5)
      seg(ctx, 5, -2, 5, 23, '#D9A968', 2)
      box(ctx, -8, -10, 16, 23, r.color, { stroke: C.ink, line: 3, r: 4 })
      box(ctx, -6.5, -2, 13, 4, 'rgba(255,255,255,0.7)', { r: 2 })
      ctx.beginPath()
      for (const [x, y] of [[-10, -9], [0, -23], [10, -9]]) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
    }
    for (let k = 0; k < LIVES; k++) label(ctx, '♥', this.w / 2 + (k - 2) * 26, this.area.y + 14, 22, { fill: k < this.lives ? '#FF5A6B' : 'rgba(255,255,255,0.25)', outline: k < this.lives ? C.ink : null })
    this.drawHud(ctx, this.score)
  }
}
