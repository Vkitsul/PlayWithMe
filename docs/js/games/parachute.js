// Parachute Drop: both jump at once over the same field in the same wind. Hold the left or right side to steer
// your canopy and land as close as you can to the middle of the target. Three jumps; the smaller total distance
// wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner } from '../draw.js'

export const JUMPS = 3, FALL = 7, STEER = 260, DAMP = 1.6, WIND = 120

/** The wind across the field at time t into a jump: two gusts, the same for both players. */
export const wind = (g, t) => WIND * (Math.sin(t * g[0] + g[1]) * 0.6 + Math.sin(t * g[2] + g[3]) * 0.4)

export class ParachuteDrop extends Scene {
  get hint() { return 'Hold left or right to steer · mind the wind · land on the target · three jumps, closest total wins' }

  build() {
    this.p = PLAYERS.map(() => ({ misses: [], held: new Map() }))
    this.jump = -1
    this.next()
  }

  next() {
    this.jump++
    this.gust = [0.6 + Math.random(), Math.random() * 6, 1.3 + Math.random(), Math.random() * 6]
    this.target = 60 + Math.random() * (this.W - 120)
    this.t0 = null
    for (const me of this.p) Object.assign(me, { x: this.W / 2, vx: 0, k: 0, landed: false })
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    const t = this.time
    this.t0 ??= t
    const into = t - this.t0
    if (into < 0) return
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.landed) continue
      const steer = Math.sign([...me.held.values()].reduce((s, v) => s + v, 0))
      me.vx += (steer * STEER + wind(this.gust, into) - DAMP * me.vx) * dt
      me.x = Math.max(14, Math.min(this.W - 14, me.x + me.vx * dt))
      me.k = into / FALL
      if (me.k < 1) continue
      me.landed = true
      const miss = Math.abs(me.x - this.target)
      me.misses.push(miss)
      this.pop(miss < 8 ? 'Bullseye!' : `${Math.round(miss)} away`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.4 })
      sfx(miss < 20 ? 'cheer' : 'thud')
      buzz(10)
    }
    if (!this.p.every(me => me.landed)) return
    if (this.jump < JUMPS - 1) {
      this.next()
      this.t0 = t + 1.6
      return
    }
    if (this.over) return
    const [a, b] = this.p.map(me => me.misses.reduce((s, m) => s + m, 0))
    this.finish(Math.abs(a - b) < 1 ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    const ground = 100
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const tg = this.sp(this.target, ground, pl)
      for (const [r, c] of [[40, C.white], [28, '#E0364F'], [16, C.white], [6, '#E0364F']]) disc(ctx, tg.x, tg.y, r, c, r === 40 ? 3 : 0, false)
      const ly = me.landed ? ground : this.H - 30 - Math.min(1, me.k) * (this.H - 30 - ground), p = this.sp(me.x, ly, pl)
      if (!me.landed) {
        const c = this.sp(me.x, ly + 34, pl)
        box(ctx, c.x - 30, c.y - 12, 60, 24, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 12 })
      }
      runner(ctx, p.x, p.y, 13, PLAYER_COLOR[pl], { angle: a })
      // A windsock: which way the gust blows right now.
      const into = this.t0 === null ? 0 : Math.max(0, this.time - this.t0), w = wind(this.gust, into) / WIND
      const s0 = this.sp(this.W / 2, this.H - 14, pl), s1 = this.sp(this.W / 2 + w * 40, this.H - 14, pl)
      box(ctx, Math.min(s0.x, s1.x), s0.y - 4, Math.abs(s1.x - s0.x) + 2, 8, '#FF8F3A', { r: 4 })
      const q = this.sp(this.W / 2, 30, pl), total = me.misses.reduce((s, m) => s + m, 0)
      label(ctx, `Jump ${Math.min(JUMPS, this.jump + 1)} of ${JUMPS} · off by ${Math.round(total)} · them ${Math.round(this.p[1 - pl].misses.reduce((s, m) => s + m, 0))}`, q.x, q.y, 15, { angle: a })
    }
  }
}
