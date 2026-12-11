// Yo-Yo: tap to throw it down. Tap again just as it reaches the bottom to tug it back up (a point, two if spot on),
// and again just as it reaches your hand to throw it straight back down, a little faster each time. Tug too soon or
// too late and the string tangles for a moment. Most points in 40 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const TIME = 40, START = 0.6, FASTEST = 0.3, FASTER = 0.95, WIN = 0.11, SPOT = 0.04, TANGLE = 1, TOP = 80, BOTTOM = 330

/** Points for a tug `off` seconds from the bottom: 2 spot on, 1 near, null for a tangle. */
export const tug = off => (Math.abs(off) <= SPOT ? 2 : Math.abs(off) <= WIN ? 1 : null)

export class YoYo extends Scene {
  get hint() { return 'Tap to throw · tap as it hits the bottom to tug it up · tap as it comes back to throw again, faster' }

  build() {
    this.p = PLAYERS.map(() => ({ state: 'hand', t0: 0, d: START, pts: 0, streak: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'carnival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], t = this.time
    if (!this.live || this.over) return
    if (me.state === 'hand') return this.throw(me)
    if (me.state === 'up') {
      // Throwing again as it arrives keeps the rhythm going.
      if (Math.abs(t - (me.t0 + me.d)) <= WIN) {
        me.d = Math.max(FASTEST, me.d * FASTER)
        return this.throw(me)
      }
      return
    }
    if (me.state !== 'down') return
    const got = tug(t - (me.t0 + me.d))
    if (got === null) return this.tangle(me, pl)
    me.pts += got
    me.streak++
    me.state = 'up'
    me.t0 = t
    sfx(got > 1 ? 'pop' : 'tap')
    buzz(6)
    if (got > 1) this.pop('Spot on!', { players: [pl], size: 24, color: C.yellow, hold: 0.1 })
  }

  throw(me) {
    me.state = 'down'
    me.t0 = this.time
    sfx('tick')
  }

  tangle(me, pl) {
    me.state = 'tangle'
    me.t0 = this.time
    me.d = START
    me.streak = 0
    sfx('thud')
    buzz(25)
    this.pop('Tangled!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.3 })
  }

  tick() {
    if (this.t0 === null) this.t0 = this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl], t = this.time - me.t0
      if (me.state === 'down' && t > me.d + WIN) this.tangle(me, pl)
      else if (me.state === 'up' && t > me.d + WIN) (me.state = 'hand'), (me.d = START), (me.streak = 0)
      else if (me.state === 'tangle' && t > TANGLE) me.state = 'hand'
    }
    if (this.time - this.t0 >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.pts)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0))
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.time - me.t0
      let f = 0
      if (me.state === 'down') f = Math.min(1, t / me.d)
      else if (me.state === 'up') f = Math.max(0, 1 - t / me.d)
      else if (me.state === 'tangle') f = 0.6
      // Measured from the hand near the middle down towards the player.
      const hand = this.sp(this.W / 2, BOTTOM + 40, pl), yo = this.sp(this.W / 2 + (me.state === 'tangle' ? Math.sin(this.time * 30) * 6 : 0), BOTTOM - (BOTTOM - TOP) * f, pl)
      blob(ctx, hand.x, hand.y, 22, PLAYER_COLOR[pl], { angle: a })
      seg(ctx, hand.x, hand.y, yo.x, yo.y, C.white, 2)
      disc(ctx, yo.x, yo.y, 20, me.state === 'tangle' ? '#999' : '#E0364F', 3.5)
      disc(ctx, yo.x, yo.y, 7, '#FFD86B', 2, false)
      const floor = this.sp(this.W / 2, TOP - 22, pl)
      seg(ctx, floor.x - 40, floor.y, floor.x + 40, floor.y, 'rgba(255,255,255,0.5)', 3)
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · ${Math.ceil(left)} s${me.streak > 2 ? ` · streak ${me.streak}` : ''}`, l.x, l.y, 15, { angle: a })
    }
  }
}
