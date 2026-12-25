// Long Drive: a three-tap golf swing. Tap to start, tap again to set the power as the bar climbs, then tap as the
// needle comes back to the mark: late or early hooks or slices the ball. Off the fairway the ball stops short.
// Three drives each; the longest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

export const DRIVES = 3, CLIMB = 1.1, BACK = 0.9, MAX = 320, FAIRWAY = 0.28

/** Metres and sideways drift (share of the distance) for power 0..1 and an aim miss of `off` (-1..1, 0 is perfect). */
export function drive(power, off) {
  const side = off * 0.9, metres = MAX * power * (1 - Math.abs(off) * 0.25)
  return { metres: Math.abs(side) > FAIRWAY ? metres * 0.6 : metres, side }
}

/** The drive at share `u` of its time: how far along it is and how high, both 0..1. It carries, bounces twice and rolls out. */
export function flight(u) {
  let t0 = 0, d0 = 0
  for (const [t1, d1, high] of [[0.6, 0.8, 1], [0.76, 0.91, 0.2], [0.86, 0.96, 0.06], [1, 1, 0]]) {
    if (u <= t1) {
      const f = (u - t0) / (t1 - t0)
      return { d: d0 + (d1 - d0) * (high ? f : 1 - (1 - f) ** 2), h: high * 4 * f * (1 - f) }
    }
    t0 = t1
    d0 = d1
  }
  return { d: 1, h: 0 }
}

export class LongDrive extends Scene {
  get hint() { return 'Tap to swing · tap to set the power · tap as the needle reaches the mark · three drives, longest total' }

  build() { this.p = PLAYERS.map(() => ({ shots: [], phase: 0, t0: 0, power: 0, ball: null })) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const len = this.H - 130
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const w = this.W * 0.22
      box(ctx, -w, -60 - len - 20, 2 * w, len + 20, '#A9E07C', { stroke: 'rgba(36,33,59,0.35)', line: 3, r: 40 })
      for (let m = 100; m <= 300; m += 100) {
        const y = -70 - (m / MAX) * len
        seg(ctx, -w + 6, y, w - 6, y, 'rgba(255,255,255,0.8)', 3)
        label(ctx, `${m} m`, -w - 28, y, 14)
      }
      for (const [x, y, r] of [[w + 24, 0.55, 17], [-w - 22, 0.46, 14]]) {
        ctx.beginPath()
        ctx.ellipse(x, -70 - len * y, r * 1.4, r, 0.2, 0, Math.PI * 2)
        ctx.fillStyle = '#F6DC9A'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      box(ctx, -56, -92, 78, 50, '#6FBF55', { stroke: C.ink, line: 3, r: 10 })
    })
  }

  /** The bar: 0..1 up over CLIMB seconds, then back down; the aim needle runs 1..-1 over BACK seconds. */
  bar(me) {
    const t = this.time - me.t0
    return me.phase === 1 ? 1 - Math.abs(1 - t / CLIMB) : me.phase === 2 ? 1 - (2 * t) / BACK : 0
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.shots.length >= DRIVES || me.ball) return
    if (me.phase === 0) return Object.assign(me, { phase: 1, t0: this.time })
    if (me.phase === 1) {
      sfx('tick')
      return Object.assign(me, { phase: 2, t0: this.time, power: Math.max(0.05, this.bar(me)) })
    }
    this.hit(pl, this.bar(me))
  }

  hit(pl, off) {
    const me = this.p[pl], shot = drive(me.power, Math.max(-1, Math.min(1, off)))
    me.phase = 0
    me.ball = { ...shot, t0: this.time }
    sfx('hit')
    buzz(10)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // Missed power: the bar fell back to nothing. Missed aim: the needle ran out.
      if (me.phase === 1 && this.time - me.t0 > 2 * CLIMB) Object.assign(me, { phase: 2, t0: this.time, power: 0.05 })
      if (me.phase === 2 && this.time - me.t0 > BACK) this.hit(pl, -1)
      if (me.ball && this.time - me.ball.t0 > 1.4) {
        me.shots.push(me.ball.metres)
        this.pop(`${Math.round(me.ball.metres)} m`, { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
        me.ball = null
      }
    }
    if (!this.over && this.p.every(me => me.shots.length >= DRIVES)) {
      const [a, b] = this.p.map(me => me.shots.reduce((s, m) => s + m, 0))
      this.finish(Math.round(a) === Math.round(b) ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const len = this.H - 130
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], swung = me.ball ? Math.min(1, (this.time - me.ball.t0) / 0.2) : 0, wind = me.phase === 1 ? this.bar(me) : me.phase === 2 ? me.power : 0
      // Little flags where the earlier drives came down.
      // Turf flying from the tee, then where the ball comes down.
      if (me.ball) for (const [at, y] of [[0, 0], [0.6, 0.8]]) {
        const f = ((this.time - me.ball.t0) / 1.2 - at) / 0.16
        if (f > 0 && f < 1) for (let i = 0; i < 6; i++) disc(ctx, me.ball.side * (me.ball.metres / MAX) * len * y * 0.9 + Math.cos(i * 1.1 + 0.3) * 22 * f, -70 - (me.ball.metres / MAX) * len * y - Math.abs(Math.sin(i * 1.1 + 0.3)) * 26 * f, 4 * (1 - f) + 1, i % 2 ? '#8A5A33' : '#5DB35F', 0, false)
      }
      me.shots.forEach((m, i) => {
        const y = -70 - (m / MAX) * len, x = -54 + i * 18
        seg(ctx, x, y, x, y - 20, C.ink, 3)
        box(ctx, x, y - 21, 14, 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 2 })
      })
      // The golfer turns the club back as the power climbs, then swings through.
      runner(ctx, -30, -66, 20, PLAYER_COLOR[pl])
      ctx.save()
      ctx.translate(-14, -66)
      ctx.rotate(1.5 + wind * 1.6 - swung * 3.4)
      seg(ctx, 0, 0, 0, -32, C.ink, 5)
      seg(ctx, 0, -32, 9, -34, C.ink, 9)
      ctx.restore()
      if (me.ball) {
        const k = Math.min(1, (this.time - me.ball.t0) / 1.2)
        for (let i = 5; i >= 0; i--) {
          const j = Math.max(0, k - i * 0.03), { d: far, h } = flight(j), d = (me.ball.metres / MAX) * len * far, x = me.ball.side * d * 0.9
          if (!i) circle(ctx, x + h * 16, -68 - d + h * 26, 7 - h * 2), (ctx.fillStyle = 'rgba(36,33,59,0.25)'), ctx.fill()
          if (i) circle(ctx, x, -70 - d, 6 - i * 0.7), (ctx.fillStyle = 'rgba(255,255,255,0.5)'), ctx.fill()
          else disc(ctx, x, -70 - d, 7 + h * 9, C.white, 3)
        }
      } else if (me.shots.length < DRIVES) disc(ctx, 0, -70, 7, C.white, 3)
      // Power, with the last of it in red, then the aim needle running over the mark.
      const v = me.phase === 1 ? this.bar(me) : me.power, h = 130, x = this.W / 2 - 48
      box(ctx, x, -70 - h, 24, h, C.cream, { stroke: C.ink, line: 4, r: 12 })
      if (v > 0.05) box(ctx, x + 3, -73 - (h - 6) * v, 18, (h - 6) * v, v > 0.85 ? '#FF5A6B' : '#FFC93D', { r: 9 })
      if (me.phase === 2) {
        box(ctx, -95, -128, 190, 22, C.cream, { stroke: C.ink, line: 4, r: 11 })
        box(ctx, -15, -125, 30, 16, '#9BE37E', { r: 5 })
        seg(ctx, this.bar(me) * 86, -136, this.bar(me) * 86, -98, '#E0364F', 6)
      }
      const total = me.shots.reduce((s, m) => s + m, 0), prompt = me.shots.length >= DRIVES ? 'Done' : me.ball ? 'Fly!' : ['Tap to swing', 'Tap for power', 'Tap at the mark'][me.phase]
      label(ctx, `${prompt} · drive ${Math.min(DRIVES, me.shots.length + 1)} of ${DRIVES} · ${Math.round(total)} m`, 0, -20, 15)
    })
  }
}
