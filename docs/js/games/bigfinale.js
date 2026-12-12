// Big Finale: five rockets with fuses of different lengths, and one moment for all of them to burst: when the bar at the
// top runs out. Tap a rocket to light it, the long fuses first. The closer to the moment, the more points. Four rounds,
// the same rockets for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const ROUNDS = 4, ROCKETS = 5, TIME = 6.5
const BURN = 36, FOOT = 72, LATE = 1

/** Fuse times in seconds, no two alike. */
export function fuses(random = Math.random) {
  for (;;) {
    const list = Array.from({ length: ROCKETS }, () => 0.9 + random() * 4.3), by = [...list].sort((a, b) => a - b)
    if (by.every((f, i) => !i || f - by[i - 1] > 0.4)) return list
  }
}

/** Up to twenty points for a burst this many seconds off the moment. */
export const worth = off => Math.max(0, Math.round(20 - Math.abs(off) * 32))

export class BigFinale extends Scene {
  get hint() { return 'Light the rockets so that all burst the moment the bar runs out · four rounds' }

  build() {
    this.round = 0
    this.p = PLAYERS.map(() => ({ score: 0 }))
    this.next()
  }

  begin() { this.t0 = this.time + 0.8 }

  next() {
    this.t0 = this.time + 0.8
    this.fuses = fuses()
    this.done = false
    for (const me of this.p) Object.assign(me, { lit: Array(ROCKETS).fill(null), burst: Array(ROCKETS).fill(false) })
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  x(i) { return this.W / 2 + (i - (ROCKETS - 1) / 2) * 66 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = Math.round((this.lp(x, y, pl).x - this.x(0)) / 66)
    if (!this.live || this.over || this.done || this.time < this.t0 || i < 0 || i >= ROCKETS || me.lit[i] !== null) return
    me.lit[i] = this.time
    sfx('tap')
    buzz(6)
  }

  tick() {
    if (this.done) return
    const end = this.t0 + TIME
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      this.fuses.forEach((f, i) => {
        if (me.burst[i] || me.lit[i] === null || this.time < me.lit[i] + f) return
        me.burst[i] = true
        const got = worth(this.time - end), p = this.sp(this.x(i), FOOT + f * BURN + 12, pl)
        me.score += got
        this.spark(p.x, p.y, 0.7, [C.yellow, '#FF8FB1', '#8FC7FF'][i % 3])
        this.pop(`+${got}`, { players: [pl], at: { x: this.x(i), y: FOOT + f * BURN + 12 }, size: 22, hold: 0.6 })
        sfx('boom')
      })
    }
    if (this.time < end + LATE) return
    this.done = true
    this.after(1.2, () => {
      if (++this.round < ROUNDS) return this.next()
      const [a, b] = this.p.map(me => me.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    })
  }

  draw(ctx) {
    const left = Math.max(0, Math.min(TIME, this.t0 + TIME - this.time)), wide = TIME * BURN
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      this.fuses.forEach((f, i) => {
        if (me.burst[i]) return
        const long = f * BURN, gone = me.lit[i] === null ? 0 : (this.time - me.lit[i]) * BURN
        const from = this.sp(this.x(i), FOOT + gone, pl), to = this.sp(this.x(i), FOOT + long, pl), top = this.sp(this.x(i), FOOT + long + 16, pl)
        seg(ctx, from.x, from.y, to.x, to.y, '#E8D3A8', 5)
        if (me.lit[i] !== null) disc(ctx, from.x, from.y, 7 + Math.sin(this.time * 30) * 2, '#FF7A2F', 0, false)
        else disc(ctx, from.x, from.y, 8, C.cream, 3, false)
        box(ctx, top.x - 11, top.y - 18, 22, 36, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 10 })
      })
      // The bar burns at the pace of the fuses, so its length tells when to light which.
      const l = this.sp(this.W / 2 - wide / 2, this.H - 50, pl), r = this.sp(this.W / 2 - wide / 2 + left * BURN, this.H - 50, pl), e = this.sp(this.W / 2 + wide / 2, this.H - 50, pl)
      seg(ctx, l.x, l.y, e.x, e.y, C.ink, 18)
      if (left > 0) seg(ctx, l.x, l.y, r.x, r.y, C.yellow, 10)
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Round ${this.round + 1} of ${ROUNDS} · you ${me.score} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}
