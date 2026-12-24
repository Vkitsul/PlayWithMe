// Number Hunt: both players see the same 25 numbered buttons scattered over their half. Find and tap the number
// called, 1 first, then 2 and so on: whoever taps it first takes the point. A wrong tap freezes you for a moment.

import { Scene, PLAYERS, buzz, sfx, leader } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, shine } from '../draw.js'

const COUNT = 25, FREEZE = 0.7, PAINT = ['#FF8A5C', '#FFC93D', '#7BD88F', '#5CC8E0', '#B48CFF']

/** COUNT spots in a w by h box, none closer than 2r + gap: the same layout for both halves. */
export function scatter(w, h, r, random = Math.random) {
  for (let size = r; ; size -= 1) {
    for (let tries = 0; tries < 40; tries++) {
      const out = []
      for (let k = 0; k < 4000 && out.length < COUNT; k++) {
        const p = { x: size + random() * (w - 2 * size), y: size + random() * (h - 2 * size) }
        if (out.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 2 * size + 6)) out.push(p)
      }
      if (out.length === COUNT) return { spots: out, r: size }
    }
  }
}

export class NumberHunt extends Scene {
  get hint() { return 'Tap the number called before your rival does' }
  get crowd() { return [[44, this.W]] }

  build() {
    const top = 24, bottom = this.H - 92
    const { spots, r } = scatter(this.W - 20, bottom - top, 24)
    this.r = r
    /** Number n sits at spots[n - 1], in local coordinates. */
    this.spots = spots.map(p => ({ x: p.x + 10, y: p.y + top, spin: (Math.random() - 0.5) * 0.6, owner: null, t: 0, ox: 0, oy: 0, vx: 0, vy: 0 }))
    this.next = 1
    this.score = [0, 0]
    this.frozen = [-9, -9]
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  tick(dt) {
    // Every ball hangs on a spring about its own place.
    for (const s of this.spots) {
      s.vx += (-s.ox * 130 - s.vx * 7) * dt
      s.vy += (-s.oy * 130 - s.vy * 7) * dt
      s.ox += s.vx * dt
      s.oy += s.vy * dt
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const a = this.angle(pl), shake = t - this.frozen[pl] < FREEZE ? Math.sin(t * 60) * 3 : 0
      this.spots.forEach((s, k) => {
        const n = k + 1, p = this.sp(s.x + s.ox + shake, s.y + s.oy, pl), pop = s.owner !== null ? Math.max(0, 1 - (t - s.t) * 4) : 0
        const r = this.r * (1 + pop * 0.3)
        const free = s.owner === null
        disc(ctx, p.x + 2, p.y + (free ? 5 : 1), r, 'rgba(36,33,59,0.25)', 0, false)
        disc(ctx, p.x, p.y, r * (free ? 1 : 0.86), free ? PAINT[n % 5] : PLAYER_COLOR[s.owner], 3.5, free)
        if (free) { disc(ctx, p.x, p.y, r * 0.7, C.cream, 2, false); shine(ctx, p.x, p.y, r) }
        const text = n === 6 || n === 9 ? `${n}.` : `${n}`
        label(ctx, text, p.x, p.y, r * (n > 9 ? 0.76 : 0.88), { fill: s.owner === null ? C.ink : C.white, outline: s.owner === null ? null : C.ink, angle: a + s.spin, alpha: s.owner === null ? 1 : 0.7 })
      })
      if (this.next <= COUNT) {
        const b = this.sp(this.W / 2 - 40, this.H - 44, pl)
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(a)
        box(ctx, -78, -26 + 4, 156, 52, C.ink, { r: 26 })
        box(ctx, -78, -26, 156, 52, C.yellow, { stroke: C.ink, line: 3, r: 26 })
        label(ctx, `Find ${this.next}`, 0, 1, 28, { fill: C.ink, outline: null, scale: this.callBump ?? 1 })
        ctx.restore()
      }
    }
    this.drawScore(ctx, this.score, this.H - 44, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl)
    const k = this.spots.findIndex(s => s.owner === null && Math.hypot(s.x - l.x, s.y - l.y) < this.r + 4)
    if (k < 0) return
    if (k + 1 !== this.next) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(25)
    }
    const s = this.spots[k]
    s.owner = pl
    s.t = this.time
    this.score[pl]++
    this.next++
    // The ones around it are knocked aside.
    for (const o of this.spots) { const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy); if (d && d < 120) (o.vx += (dx / d) * (120 - d) * 2.6), (o.vy += (dy / d) * (120 - d) * 2.6) }
    this.bump(this, 'callBump', 1.3)
    const p = this.sp(s.x, s.y, pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 10)
    sfx('pop')
    buzz(8)
    if (this.next > COUNT) this.after(0.8, () => this.finish(leader(this.score)))
  }
}
