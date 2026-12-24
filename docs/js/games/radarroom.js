// Radar Room: the beam goes round, and a plane lights up only for a moment as it passes. Work out where it has got to and tap it. Birds
// light up too, but cost a point. The same sky for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, circle, disc, label, seg } from '../draw.js'

export const DURATION = 45, R = 148, REACH = 34
const MID = { x: 189, y: 206 }

/** What flies and when: from one point of the rim to another. */
export function sky(random = Math.random) {
  const out = []
  for (let t = 0.2; t < DURATION - 2; t += 1.25 - 0.45 * (t / DURATION) + random() * 0.5) {
    const a = random() * Math.PI * 2, b = a + Math.PI * (0.65 + random() * 0.7), v = 34 + random() * 22 + t * 0.4
    const x = Math.cos(a) * R, y = Math.sin(a) * R, dx = Math.cos(b) * R - x, dy = Math.sin(b) * R - y, d = Math.hypot(dx, dy)
    out.push({ t, x, y, vx: (dx / d) * v, vy: (dy / d) * v, bird: random() < 0.25 })
  }
  return out
}

export const where = (f, t) => ({ x: f.x + f.vx * (t - f.t), y: f.y + f.vy * (t - f.t) })
export const inside = (f, t) => { const p = where(f, t); return t >= f.t && Math.hypot(p.x, p.y) < R + 1 }
/** The beam's angle; it turns a little faster all the time. */
export const beam = t => 2.6 * t + 0.016 * t * t

export class RadarRoom extends Scene {
  get hint() { return 'Planes show only when the beam passes · tap where they are now · birds cost a point' }

  build() {
    this.timeLeft = DURATION
    this.all = sky()
    this.p = PLAYERS.map(() => ({ n: 0, gone: new Set(), blips: new Map() }))
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    for (const pl of PLAYERS) {
      const p = this.sp(MID.x, MID.y, pl)
      // The desk it is built into: steel with screws, lamps and knobs in its corners.
      box(ctx, p.x - R - 26, p.y - R - 24, R * 2 + 52, R * 2 + 48, '#4A4768', { stroke: C.ink, line: 5, r: 34 })
      box(ctx, p.x - R - 20, p.y - R - 18, R * 2 + 40, R * 2 + 36, '#625E86', { r: 28 })
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        const x = p.x + u * (R - 3), y = p.y + v * (R - 3)
        if (u * v > 0) { disc(ctx, x, y, 15, '#2C2947', 4, false); disc(ctx, x, y, 10, '#FF7A6B', 3); seg(ctx, x, y, x + 5, y - 6, C.white, 3) }
        else for (const [k, col] of ['#7CF08A', C.yellow, '#FF6B7A'].entries()) disc(ctx, x + (k - 1) * 13 * u, y + (k - 1) * 13 * v * -1, 5, col, 2.5, false)
      }
      disc(ctx, p.x, p.y, R + 13, '#2C2947', 5, false)
      const glow = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, R)
      glow.addColorStop(0, '#1C6B55')
      glow.addColorStop(1, '#0A2E2A')
      disc(ctx, p.x, p.y, R + 2, '#0E3B33', 4, false)
      circle(ctx, p.x, p.y, R)
      ctx.fillStyle = glow
      ctx.fill()
      for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2, r = k % 3 ? 6 : 10; seg(ctx, p.x + Math.cos(a) * (R + 10), p.y + Math.sin(a) * (R + 10), p.x + Math.cos(a) * (R + 10 - r), p.y + Math.sin(a) * (R + 10 - r), 'rgba(160,255,200,0.75)', k % 3 ? 1.5 : 3) }
      for (const k of [0.33, 0.66]) { circle(ctx, p.x, p.y, R * k); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(120,240,170,0.3)'; ctx.stroke() }
      seg(ctx, p.x - R, p.y, p.x + R, p.y, 'rgba(120,240,170,0.25)', 1.5)
      seg(ctx, p.x, p.y - R, p.x, p.y + R, 'rgba(120,240,170,0.25)', 1.5)
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl), at = { x: l.x - MID.x, y: l.y - MID.y }
    if (Math.hypot(at.x, at.y) > R + 10) return
    const hit = this.all.map((f, i) => ({ f, i, d: Math.hypot(where(f, this.now).x - at.x, where(f, this.now).y - at.y) })).filter(h => h.d < REACH && inside(h.f, this.now) && !me.gone.has(h.i)).sort((a, b) => a.d - b.d)[0]
    const s = this.sp(l.x, l.y, pl)
    if (!hit) { this.puff(s.x, s.y, '#4C8F78', 8, 4); return sfx('tick') }
    me.gone.add(hit.i)
    me.n = Math.max(0, me.n + (hit.f.bird ? -1 : 1))
    sfx(hit.f.bird ? 'splat' : 'pop')
    buzz(hit.f.bird ? 25 : 8)
    this.puff(s.x, s.y, hit.f.bird ? '#FF8A7A' : '#9CF5BF', 14, 8)
    this.pop(hit.f.bird ? 'A bird! −1' : '+1', { players: [pl], at: { x: l.x, y: l.y + 26 }, size: 24, color: hit.f.bird ? '#FF8A7A' : C.yellow, hold: 0.15 })
  }

  tick(dt) {
    const before = beam(this.now)
    this.timeLeft -= dt
    const turned = beam(this.now) - before
    this.all.forEach((f, i) => {
      if (!inside(f, this.now)) return
      const p = where(f, this.now), off = (((beam(this.now) - Math.atan2(p.y, p.x)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
      if (off <= turned) for (const me of this.p) if (!me.gone.has(i)) me.blips.set(i, { ...p, t: this.now })
    })
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 22, pl), at = (x, y) => { const p = this.sp(MID.x + x, MID.y + y, pl); return [p.x, p.y] }
      if (this.live || this.over) {
        // The beam and its fading tail.
        for (let k = 14; k >= 0; k--) { const b = beam(this.now) - k * 0.035; seg(ctx, ...at(0, 0), ...at(Math.cos(b) * R, Math.sin(b) * R), `rgba(140,255,180,${k ? 0.16 - k * 0.01 : 0.95})`, k ? 7 : 3) }
        // A gleam on the glass.
        this.facing(ctx, MID.x, MID.y, pl, () => { ctx.beginPath(); ctx.ellipse(-R * 0.36, -R * 0.62, R * 0.42, R * 0.16, -0.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill() })
        for (const [i, b] of me.blips) {
          const f = this.all[i], age = (this.now - b.t) / 1.5
          if (age > 1 || me.gone.has(i)) { me.blips.delete(i); continue }
          ctx.globalAlpha = 1 - age ** 3
          if (f.bird) for (const s of [-1, 1]) { seg(ctx, ...at(b.x, b.y), ...at(b.x + s * 8, b.y + 7), '#FFC9A8', 4); seg(ctx, ...at(b.x + s * 8, b.y + 7), ...at(b.x + s * 16, b.y + 2), '#FFC9A8', 4) }
          else {
            const d = Math.hypot(f.vx, f.vy), [u, v] = [f.vx / d, f.vy / d]
            seg(ctx, ...at(b.x - u * 13, b.y - v * 13), ...at(b.x + u * 15, b.y + v * 15), '#B8FFD0', 5)
            for (const s of [-1, 1]) { seg(ctx, ...at(b.x + u * 3, b.y + v * 3), ...at(b.x - u * 6 - v * s * 14, b.y - v * 6 + u * s * 14), '#B8FFD0', 4); seg(ctx, ...at(b.x - u * 11, b.y - v * 11), ...at(b.x - u * 15 - v * s * 6, b.y - v * 15 + u * s * 6), '#B8FFD0', 3) }
          }
          ctx.globalAlpha = 1
        }
      }
      label(ctx, `${me.n} planes · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
