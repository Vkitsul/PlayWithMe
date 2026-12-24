// Big Finale: five rockets with fuses of different lengths, and one moment for all of them to burst: when the bar at the
// top runs out. Tap a rocket to light it, the long fuses first. The closer to the moment, the more points. Four rounds,
// the same rockets for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const ROUNDS = 4, ROCKETS = 5, TIME = 6.5
const BURN = 36, FOOT = 72, LATE = 1, PAINT = ['#FFD34D', '#FF8FB1', '#8FC7FF', '#9BE08A', '#C6A6FF']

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
    this.p = PLAYERS.map(() => ({ score: 0, shells: [] }))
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
        this.spark(p.x, p.y, 0.7, PAINT[i])
        // The better the moment, the bigger the flower in the sky.
        me.shells.push({ x: this.x(i), y: FOOT + f * BURN + 20, t: this.time, size: 0.45 + got / 30, col: PAINT[i] })
        if (got > 15) this.shake(4)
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      me.shells = me.shells.filter(s => this.time - s.t < 1.5)
      for (const s of me.shells) this.facing(ctx, s.x, s.y, pl, () => {
        // Stars slowed by the air, sinking as they fade.
        const t = this.time - s.t, far = (1 - Math.exp(-3.2 * t)) * 78 * s.size, was = (1 - Math.exp(-3.2 * Math.max(0, t - 0.1))) * 78 * s.size
        ctx.globalAlpha = Math.max(0, 1 - t / 1.5)
        disc(ctx, 0, 0, far * 0.9, 'rgba(255,255,255,0.08)', 0, false)
        for (let k = 0; k < 20; k++) { const u = (k * Math.PI) / 10, m = k % 2 ? 1 : 0.6, c = Math.cos(u) * m, v = Math.sin(u) * m; seg(ctx, c * was, v * was + 24 * Math.max(0, t - 0.1) ** 2, c * far, v * far + 24 * t * t, k % 2 ? s.col : C.white, 4.5) }
        ctx.globalAlpha = 1
      })
      this.fuses.forEach((f, i) => {
        if (me.burst[i]) return
        const long = f * BURN, gone = me.lit[i] === null ? 0 : (this.time - me.lit[i]) * BURN
        const from = this.sp(this.x(i), FOOT + gone, pl), to = this.sp(this.x(i), FOOT + long, pl)
        for (const [w, col] of [[8, C.ink], [4.5, '#E8D3A8']]) seg(ctx, from.x, from.y, to.x, to.y, col, w)
        for (let v = Math.ceil(gone / 9) * 9; v < long; v += 9) { const p = this.sp(this.x(i) - 2, FOOT + v, pl), q = this.sp(this.x(i) + 2, FOOT + v + 3, pl); seg(ctx, p.x, p.y, q.x, q.y, '#A5814E', 1.8) }
        const lit = me.lit[i] !== null, end = lit ? 1 - Math.max(0, long - gone) / long : 0
        if (lit) {
          for (let k = 0; k < 6; k++) { const u = Math.random() * 6.28, r = 7 + Math.random() * 11; seg(ctx, from.x, from.y, from.x + Math.cos(u) * r, from.y + Math.sin(u) * r, k % 2 ? C.yellow : '#FF7A2F', 2.5) }
          disc(ctx, from.x, from.y, 6 + Math.sin(this.time * 30) * 2, '#FFE9A0', 0, false)
        } else disc(ctx, from.x, from.y, 8, C.cream, 3, false)
        // The rocket trembles more and more as the spark gets near.
        this.facing(ctx, this.x(i) + (lit ? Math.sin(this.time * 70 + i) * end * 2.5 : 0), FOOT + long + 16, pl, () => {
          seg(ctx, 9, -4, 9, 34, C.ink, 6)
          seg(ctx, 9, -4, 9, 34, '#C98F55', 3)
          box(ctx, -11, -13, 22, 32, PAINT[i], { stroke: C.ink, line: 4, r: 4 })
          for (const y of [-5, 5]) seg(ctx, -8, y + 5, 8, y, C.white, 4)
          ctx.beginPath()
          for (const [x, y] of [[-16, -12], [0, -32], [16, -12]]) ctx.lineTo(x, y)
          ctx.closePath()
          ctx.fillStyle = PLAYER_COLOR[pl]
          ctx.fill()
          ctx.lineWidth = 4
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
        })
      })
      // The bar burns at the pace of the fuses, so its length tells when to light which.
      const l = this.sp(this.W / 2 - wide / 2, this.H - 50, pl), r = this.sp(this.W / 2 - wide / 2 + left * BURN, this.H - 50, pl), e = this.sp(this.W / 2 + wide / 2, this.H - 50, pl)
      seg(ctx, l.x, l.y, e.x, e.y, C.ink, 18)
      if (left > 0) seg(ctx, l.x, l.y, r.x, r.y, C.yellow, 10)
      if (left > 0 && left < TIME) disc(ctx, r.x, r.y, 9 + Math.sin(this.time * 28) * 3, '#FF7A2F', 0, false)
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Round ${this.round + 1} of ${ROUNDS} · you ${me.score} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}
