// Trampoline: bounce higher by tapping just as you land on the mat. Up in the air, tap to start a somersault; land
// in the middle of one and you crash back to a little hop. Every somersault scores more the higher you bounce.
// Forty seconds; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const TIME = 40, G = 900, MIN = 60, MAX = 320, BOOST = 1.25, LOSS = 0.85, WINDOW = 0.15, FLIP = 0.55, STUN = 1

/** Air time for a bounce to height h. */
export const air = h => 2 * Math.sqrt((2 * h) / G)
/** The next bounce: timed taps climb, missed ones sink. */
export const next = (h, timed) => Math.max(MIN, Math.min(MAX, timed ? h * BOOST : h * LOSS))
/** Points for a somersault at height h. */
export const points = h => Math.round(h / 20)

export class Trampoline extends Scene {
  get hint() { return 'Tap as you land to bounce higher · tap in the air to somersault · land mid-flip and you crash · 40 seconds' }

  build() {
    this.p = PLAYERS.map(() => ({ h: MIN, t0: 0, timed: false, flip: null, spins: 0, score: 0, stun: -9 }))
    this.end = null
  }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  /** Seconds until this player next lands. */
  left(me) { return me.t0 + air(me.h) - this.time }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], t = this.time
    if (!this.live || this.over || t - me.stun < STUN) return
    // Near the mat: a push for the next bounce. Up in the air: a somersault.
    if (this.left(me) < WINDOW) {
      me.timed = true
      return sfx('tick')
    }
    if (me.flip === null) {
      me.flip = t
      sfx('tap')
    }
  }

  tick() {
    const t = this.time
    this.end ??= t + TIME
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.flip !== null && t - me.flip >= FLIP) {
        me.flip = null
        me.spins++
        me.score += points(me.h)
      }
      if (this.left(me) > 0) continue
      if (me.flip !== null) {
        // Landed mid-somersault.
        Object.assign(me, { h: MIN, flip: null, stun: t, timed: false, t0: t })
        sfx('thud')
        buzz(30)
        continue
      }
      Object.assign(me, { h: next(me.h, me.timed), timed: false, t0: t })
      sfx('beat')
    }
    if (t >= this.end && !this.over) {
      const [a, b] = this.p.map(me => me.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), mat = 70
      const m0 = this.sp(this.W / 2 - 80, mat, pl), m1 = this.sp(this.W / 2 + 80, mat - 10, pl)
      box(ctx, Math.min(m0.x, m1.x), Math.min(m0.y, m1.y), 160, 10, '#24213B', { r: 5 })
      // Height of the jumper: a parabola over the air time; the drawing maps 320 to the far end of the half.
      const k = Math.min(1, (t - me.t0) / air(me.h)), up = 4 * me.h * k * (1 - k), scale = (this.H - mat - 60) / MAX
      const p = this.sp(this.W / 2, mat + 20 + up * scale, pl)
      const spin = me.flip !== null ? ((t - me.flip) / FLIP) * Math.PI * 2 : 0
      blob(ctx, p.x, p.y, 20, PLAYER_COLOR[pl], { angle: a + spin, mood: t - me.stun < STUN ? 'wow' : 'happy' })
      const bar = this.sp(this.W - 30, mat, pl), hb = (me.h / MAX) * 120
      box(ctx, bar.x - 8, pl ? bar.y : bar.y - hb, 16, hb, '#FFC93D', { stroke: C.ink, line: 2, r: 6 })
      const q = this.sp(this.W / 2, 30, pl), secs = Math.max(0, Math.ceil((this.end ?? t + TIME) - t))
      label(ctx, `${me.score} points · ${me.spins} flips · ${secs} s`, q.x, q.y, 17, { angle: a })
    }
  }
}
