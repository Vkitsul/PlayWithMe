// Rocket Rings: three rockets climb, each with a ring of its own in the sky. Tap a rocket's lane when it is inside the ring:
// two points for the middle, one for nearly, and a point lost for a miss. The same rockets for both. First to thirty.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'

export const GOAL = 30, NEAR = 30, RIGHT = 12
const LOW = 70, TOP = 384, LANE = 118, PAINT = ['#FF8A5C', '#FFD34D', '#7BE0D0'], REST = 0.45

/** How a tap counts with the rocket `d` away from the middle of its ring. */
export const worth = d => (Math.abs(d) < RIGHT ? 2 : Math.abs(d) < NEAR ? 1 : -1)

/** One rocket: speed and ring. They get quicker. */
export const rocket = (n, random = Math.random) => ({ v: 95 + random() * 90 + Math.min(n, 12) * 7, ring: 170 + random() * 160 })

export class RocketRings extends Scene {
  get hint() { return 'Tap the lane when its rocket is inside the ring · middle 2, nearly 1, a miss costs 1 · first to thirty' }

  build() {
    this.all = PAINT.map(() => Array.from({ length: 99 }, (_, n) => rocket(n)))
    this.p = PLAYERS.map(() => ({ score: 0, lanes: PAINT.map((_, k) => ({ n: 0, t: -k * 0.5 })), bursts: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  now(lane, k) { const r = this.all[k][lane.n % 99]; return { ...r, y: LOW + Math.max(0, lane.t) * r.v } }
  fresh(lane) { lane.n++; lane.t = -REST }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), k = Math.round((l.x - this.W / 2) / LANE) + 1, lane = me.lanes[k]
    if (!this.live || this.over || !lane || lane.t < 0) return
    const r = this.now(lane, k), n = worth(r.y - r.ring)
    me.score = Math.max(0, me.score + n)
    me.bursts.push({ k, y: r.y, n, t: this.time })
    me.bursts = me.bursts.slice(-6)
    this.fresh(lane)
    sfx(n > 1 ? 'boom' : n ? (n > 0 ? 'pop' : 'splat') : 'tick')
    buzz(n > 0 ? 8 : 20)
    if (me.score >= GOAL) this.finish(pl)
  }

  tick(dt) {
    for (const me of this.p) me.lanes.forEach((lane, k) => {
      lane.t += dt
      if (this.now(lane, k).y > TOP) this.fresh(lane)
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), up = pl ? 1 : -1, on = this.live || this.over
      me.lanes.forEach((lane, k) => {
        const x = this.W / 2 + (k - 1) * LANE, r = this.now(lane, k), p = this.sp(x, r.y, pl), q = this.sp(x, r.ring, pl), f = this.sp(x, 58, pl)
        box(ctx, f.x - 50, f.y - 9, 100, 18, PAINT[k], { stroke: C.ink, line: 4, r: 8 })
        if (!on || this.over || lane.t < 0) return
        for (const [w, col] of [[10, C.ink], [5, PAINT[k]]]) { circle(ctx, q.x, q.y, 27); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        seg(ctx, p.x, p.y - up * 14, p.x, p.y - up * (32 + Math.sin(this.time * 40) * 5), '#FFB347', 9)
        box(ctx, p.x - 10, p.y - 17, 20, 34, C.white, { stroke: C.ink, line: 3.5, r: 9 })
        circle(ctx, p.x, p.y + up * 9, 6)
        ctx.fillStyle = '#FF5A5A'
        ctx.fill()
      })
      for (const b of me.bursts) {
        const t = (this.time - b.t) / 0.7, p = this.sp(this.W / 2 + (b.k - 1) * LANE, b.y, pl)
        if (t >= 1) continue
        if (b.n > 0) for (let i = 0; i < 12; i++) { const c = Math.cos((i / 6) * Math.PI), s = Math.sin((i / 6) * Math.PI), r = 14 + t * 40; seg(ctx, p.x + c * r, p.y + s * r, p.x + c * (r + 9 * (1 - t)), p.y + s * (r + 9 * (1 - t)), b.n > 1 ? C.yellow : PAINT[b.k], 5) }
        label(ctx, b.n > 0 ? `+${b.n}` : '−1', p.x, p.y, 26, { angle: a, alpha: 1 - t })
      }
      const t = this.sp(this.W / 2, 26, pl)
      label(ctx, `You ${me.score} · them ${this.p[1 - pl].score} · first to ${GOAL}`, t.x, t.y, 18, { angle: a })
    }
  }
}
