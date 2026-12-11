// Kayak Slalom: paddle with taps on the left and right of your half. Each stroke pushes you on and turns you away from
// that side, so alternate to go straight. Pass between the poles of every gate; a missed gate adds three seconds.
// Both run the same course; the lower time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const GATES = 20, GAP = 80, SPACING = 300, STROKE = 55, TURN = 70, DRAG = 0.8, PENALTY = 3, CURRENT = 30

/** The gates: middle x of each, down the course. */
export const course = (W, random = Math.random) => Array.from({ length: GATES }, () => 60 + random() * (W - 120))

export class KayakSlalom extends Scene {
  get hint() { return 'Tap left and right to paddle · a stroke turns you away from its side · pass between every pair of poles' }

  build() {
    this.gates = course(this.W)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, d: 0, v: 0, vx: 0, gate: 0, missed: 0, done: null }))
    this.clock = null
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }
  get end() { return (GATES + 0.5) * SPACING }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.done !== null) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1
    me.v += STROKE
    me.vx -= side * TURN
    sfx('splash')
  }

  tick(dt) {
    this.clock ??= this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.done !== null) continue
      me.v = CURRENT + (me.v - CURRENT) * Math.exp(-DRAG * dt)
      me.vx *= Math.exp(-2 * dt)
      me.d += me.v * dt
      me.x = Math.max(14, Math.min(this.W - 14, me.x + me.vx * dt))
      while (me.gate < GATES && me.d >= (me.gate + 1) * SPACING) {
        const ok = Math.abs(me.x - this.gates[me.gate]) < GAP / 2
        if (!ok) {
          me.missed++
          sfx('thud')
          buzz(20)
          this.pop(`Missed a gate · +${PENALTY} s`, { players: [pl], size: 24, color: '#FFB3BB', hold: 0.3 })
        } else sfx('tick')
        me.gate++
      }
      if (me.d >= this.end) me.done = this.now + me.missed * PENALTY
    }
    if (this.over || this.p.some(m => m.done === null)) return
    const [a, b] = this.p.map(m => m.done)
    this.finish(Math.abs(a - b) < 0.01 ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), view = me.d - 60
      // Gates ahead of the kayak, scrolling down toward the player.
      this.gates.forEach((gx, k) => {
        const y = (k + 1) * SPACING - view + 90
        if (y < 40 || y > this.H + 20) return
        for (const s of [-1, 1]) {
          const p = this.sp(gx + (s * GAP) / 2, y, pl)
          disc(ctx, p.x, p.y, 7, k < me.gate ? '#8A8FA0' : k % 2 ? '#E0364F' : '#3FBF5A', 2.5)
        }
      })
      const k = this.sp(me.x, 90, pl)
      box(ctx, k.x - 9, k.y - 24, 18, 48, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 9 })
      blob(ctx, k.x, k.y, 9, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 30, pl), time = me.done ?? this.now + me.missed * PENALTY
      label(ctx, `Gate ${Math.min(GATES, me.gate + 1)} of ${GATES} · ${time.toFixed(1)} s${me.missed ? ` (${me.missed} missed)` : ''}`, t.x, t.y, 15, { angle: a })
      for (const [side, txt] of [[-1, 'stroke'], [1, 'stroke']]) {
        const q = this.sp(this.W / 2 + side * (this.W / 3), 58, pl)
        label(ctx, side < 0 ? `◀ ${txt}` : `${txt} ▶`, q.x, q.y, 12, { angle: a, alpha: 0.6 })
      }
    }
  }
}
