// Gong Rings: a ring spreads from the gong. Strike when it meets the golden circle, up to ten points the nearer you are. The
// circle is somewhere else every time, and the rings get faster. Twelve rings, the same for both; most points win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const MANY = 12, REST = 0.9
const MID = 228

export const rings = (random = Math.random) => Array.from({ length: MANY }, (_, i) => ({ goal: 78 + random() * 82, v: 62 + i * 8 + random() * 25 }))

/** Points for striking with the ring `off` away from the circle. */
export const points = off => Math.max(0, 10 - Math.floor(Math.abs(off) / 2.5))

export class GongRings extends Scene {
  get hint() { return 'Strike when the ring meets the golden circle · twelve rings · most points win' }

  build() {
    this.all = rings()
    this.p = PLAYERS.map(() => ({ score: 0, at: null, got: 0 }))
    this.n = 0
    this.t0 = 0
  }

  begin() { this.t0 = this.time }

  get r() { return 26 + Math.max(0, this.time - this.t0) * this.all[this.n].v }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.at !== null || this.r < 45) return
    me.at = this.r
    me.got = points(me.at - this.all[this.n].goal)
    me.score += me.got
    sfx(me.got > 7 ? 'cheer' : me.got ? 'hit' : 'thud')
    buzz(me.got > 7 ? 15 : 6)
    if (me.got === 10) this.pop('Perfect!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  tick() {
    const { goal, v } = this.all[this.n]
    if (this.r < goal + 34 + REST * v) return
    if (this.n === MANY - 1) { const [a, b] = this.p.map(me => me.score); return this.finish(a === b ? null : a > b ? 0 : 1) }
    this.n++
    this.t0 = this.time
    for (const me of this.p) me.at = null
  }

  draw(ctx) {
    const { goal } = this.all[this.n]
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), ring = (r, col, w) => { circle(ctx, m.x, m.y, r); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
      if (this.live || this.over) {
        ring(goal, C.ink, 13)
        ring(goal, C.yellow, 7)
        if (this.r < goal + 34) (ring(this.r, C.ink, 8), ring(this.r, C.white, 3.5))
        if (me.at !== null) ring(me.at, PLAYER_COLOR[pl], 5)
      }
      // A bronze gong on its stand, with a beater that swings when it is struck.
      this.facing(ctx, this.W / 2, MID, pl, () => {
        const shake = me.at !== null ? Math.sin(this.time * 50) * 1.5 : 0
        ctx.translate(shake, 0)
        for (const side of [-1, 1]) seg(ctx, side * 20, -36, side * 13, -26, C.ink, 3)
        disc(ctx, 0, 0, 34, '#D99A2B', 5)
        disc(ctx, 0, 0, 26, '#F0BE4E', 3, false)
        disc(ctx, 0, 0, 13, '#FFE08A', 3, false)
        for (let k = 0; k < 8; k++) disc(ctx, Math.cos(k * 0.785) * 30, Math.sin(k * 0.785) * 30, 1.8, C.ink, 0, false)
        box(ctx, -34, -42, 68, 9, '#A8322F', { stroke: C.ink, line: 3.5, r: 4 })
        ctx.rotate(me.at !== null ? -0.5 : 0.25)
        seg(ctx, 34, 44, 26, 16, C.ink, 8)
        seg(ctx, 34, 44, 26, 16, '#C98A4A', 4)
        disc(ctx, 25, 12, 8, C.red, 3, false)
      })
      const t = this.sp(this.W / 2, 26, pl), g = this.sp(this.W / 2, MID, pl)
      if (me.at !== null) label(ctx, `+${me.got}`, g.x, g.y, 24, { angle: a })
      label(ctx, `Ring ${this.n + 1} of ${MANY} · you ${me.score} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}
