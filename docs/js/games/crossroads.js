// Crossroads: you run the lights at a busy crossing. Cars come along both roads; only one road has green at a time,
// and a tap switches it. Every car through scores; let cars from both roads into the middle at once and they crash,
// costing points and blocking the crossing for a moment. Both crossings get the same traffic. 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const TIME = 45, SPEED = 150, GAP = 38, BOX = 26, CRASH = 3, CLEAR = 1.5

/** Arrival times for each road over the whole game; the same list goes to both players. */
export function traffic(random = Math.random) {
  return [0, 1].map(() => {
    const out = []
    for (let t = 0.5 + random(); t < TIME; t += 0.9 + random() * 1.6) out.push(t)
    return out
  })
}

/** True when cars of both roads are inside the crossing. */
export const crash = (cars, mid) => [0, 1].every(r => cars.some(c => c.road === r && Math.abs(c.s - mid[r]) < BOX))

export class Crossroads extends Scene {
  get hint() { return 'Tap to switch which road has green · every car through scores · cars from both roads in the middle crash · 45 seconds' }

  build() {
    this.plan = traffic()
    this.p = PLAYERS.map(() => ({ cars: [], green: 0, next: [0, 0], through: 0, crashes: 0, blocked: -9 }))
    this.cy = 200
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  /** Where each road meets the crossing, measured along the road from where cars appear. */
  get mid() { return [this.W / 2 + 20, this.H + 20 - this.cy] }
  at(c) { return c.road ? { x: this.W / 2, y: this.H + 20 - c.s } : { x: -20 + c.s, y: this.cy } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    me.green = 1 - me.green
    sfx('tick')
  }

  tick(dt) {
    this.t0 ??= this.time
    const now = this.time - this.t0, mid = this.mid
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const r of [0, 1]) while (me.next[r] < this.plan[r].length && this.plan[r][me.next[r]] <= now) {
        me.cars.push({ road: r, s: 0 })
        me.next[r]++
      }
      const blocked = this.time - me.blocked < CLEAR
      for (const r of [0, 1]) {
        // Front car first, so each car can keep its distance from the one ahead.
        const line = me.cars.filter(c => c.road === r).sort((a, b) => b.s - a.s)
        const stop = mid[r] - BOX - 14
        line.forEach((c, k) => {
          let s = c.s + SPEED * dt
          if ((me.green !== r || blocked) && c.s <= stop) s = Math.min(s, stop)
          if (k > 0) s = Math.min(s, line[k - 1].s - GAP)
          c.s = Math.max(c.s, s)
        })
      }
      if (crash(me.cars, mid)) {
        me.cars = me.cars.filter(c => Math.abs(c.s - mid[c.road]) >= BOX)
        me.crashes++
        me.blocked = this.time
        const p = this.sp(this.W / 2, this.cy, pl)
        this.puff(p.x, p.y, '#8A8FA0', 18, 8)
        sfx('boom')
        buzz(40)
      }
      const before = me.cars.length
      me.cars = me.cars.filter(c => c.s < (c.road ? this.H + 60 : this.W + 40))
      me.through += before - me.cars.length
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(me => me.through - CRASH * me.crashes)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const h0 = this.sp(0, this.cy - 22, pl), h1 = this.sp(this.W, this.cy + 22, pl)
      box(ctx, Math.min(h0.x, h1.x), Math.min(h0.y, h1.y), this.W, 44, '#5A5A6E', { r: 0 })
      const v0 = this.sp(this.W / 2 - 22, 0, pl), v1 = this.sp(this.W / 2 + 22, this.H, pl)
      box(ctx, Math.min(v0.x, v1.x), Math.min(v0.y, v1.y), 44, this.H, '#5A5A6E', { r: 0 })
      // The two lights: one per road, beside its stop line.
      const blocked = this.time - me.blocked < CLEAR
      const l0 = this.sp(this.W / 2 - 50, this.cy + 40, pl), l1 = this.sp(this.W / 2 + 40, this.cy + 52, pl)
      disc(ctx, l0.x, l0.y, 11, me.green === 0 && !blocked ? '#3FBF5A' : '#E0364F', 3)
      disc(ctx, l1.x, l1.y, 11, me.green === 1 && !blocked ? '#3FBF5A' : '#E0364F', 3)
      for (const c of me.cars) {
        const q = this.at(c), p = this.sp(q.x, q.y, pl), long = c.road === 0
        box(ctx, p.x - (long ? 15 : 10), p.y - (long ? 10 : 15), long ? 30 : 20, long ? 20 : 30, c.road ? '#FFC93D' : '#3FBF5A', { stroke: C.ink, line: 2.5, r: 6 })
      }
      const t = this.sp(this.W / 2, 30, pl), now = this.t0 === null ? 0 : this.time - this.t0
      label(ctx, `${me.through - CRASH * me.crashes} points · ${Math.max(0, Math.ceil(TIME - now))} s`, t.x, t.y, 17, { angle: a })
      const tag = this.sp(this.W - 40, 30, pl)
      disc(ctx, tag.x, tag.y, 10, PLAYER_COLOR[pl], 2, false)
    }
  }
}
