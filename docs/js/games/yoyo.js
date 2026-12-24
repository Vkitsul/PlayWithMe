// Yo-Yo: tap to throw it down. Tap again just as it reaches the bottom to tug it back up (a point, two if spot on),
// and again just as it reaches your hand to throw it straight back down, a little faster each time. Tug too soon or
// too late and the string tangles for a moment. Most points in 40 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const TIME = 40, START = 0.6, FASTEST = 0.3, FASTER = 0.95, WIN = 0.11, SPOT = 0.04, TANGLE = 1, TOP = 80, BOTTOM = 330

/** Points for a tug `off` seconds from the bottom: 2 spot on, 1 near, null for a tangle. */
export const tug = off => (Math.abs(off) <= SPOT ? 2 : Math.abs(off) <= WIN ? 1 : null)

export class YoYo extends Scene {
  get hint() { return 'Tap to throw · tap as it hits the bottom to tug it up · tap as it comes back to throw again, faster' }

  build() {
    this.p = PLAYERS.map(() => ({ state: 'hand', t0: 0, d: START, pts: 0, streak: 0, turn: 0, sway: 0, swayV: 0, dip: 0 }))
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
    me.dip = -1
    const at = this.sp(this.W / 2 + me.sway, TOP - 16, pl)
    this.spark(at.x, at.y, got > 1 ? 0.9 : 0.4, C.yellow)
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
    me.dip = 1
    me.swayV += (Math.random() - 0.5) * 260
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

  /** How far down it is, 0 in the hand to 1: it speeds up falling and slows down climbing. */
  down(me) {
    const k = Math.min(1, (this.time - me.t0) / me.d)
    return me.state === 'down' ? k ** 1.6 : me.state === 'up' ? (1 - k) ** 1.6 : me.state === 'tangle' ? 0.6 : 0
  }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl], t = this.time - me.t0
      // It spins hardest on the way down, and swings a little on its string.
      me.turn += (me.state === 'hand' ? 1.5 : me.state === 'tangle' ? 3 : me.state === 'down' ? 34 : -34) * dt
      me.swayV += (-me.sway * 60 - me.swayV * 1.8) * dt
      me.sway += me.swayV * dt
      me.dip *= Math.exp(-9 * dt)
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
      const me = this.p[pl], a = this.angle(pl), f = this.down(me)
      // Measured from the hand near the middle down towards the player.
      const hand = this.sp(this.W / 2, BOTTOM + 40 - me.dip * 14, pl), yo = this.sp(this.W / 2 + me.sway * f + (me.state === 'tangle' ? Math.sin(this.time * 30) * 6 : 0), BOTTOM - (BOTTOM - TOP) * f, pl)
      blob(ctx, hand.x, hand.y, 22, PLAYER_COLOR[pl], { angle: a, look: yo, mood: me.state === 'tangle' ? 'sad' : me.streak > 2 ? 'wow' : 'happy' })
      seg(ctx, hand.x, hand.y, yo.x, yo.y, C.ink, 5)
      seg(ctx, hand.x, hand.y, yo.x, yo.y, C.white, 2.5)
      if (me.state === 'tangle') for (let k = 0; k < 3; k++) { circle(ctx, yo.x + Math.sin(k * 2) * 14, yo.y + (pl ? 26 : -26) + Math.cos(k * 2) * 8, 11); ctx.lineWidth = 2.5; ctx.strokeStyle = C.white; ctx.stroke() }
      // The yo-yo turns as it goes: a star on its side shows it.
      ctx.save()
      ctx.translate(yo.x, yo.y)
      ctx.rotate(me.turn)
      disc(ctx, 0, 0, 27, me.state === 'tangle' ? '#A7A3B8' : PLAYER_COLOR[pl], 4)
      disc(ctx, 0, 0, 18, C.white, 2.5, false)
      ctx.beginPath()
      for (let k = 0; k < 10; k++) ctx.lineTo(Math.sin(k * 0.628) * (k % 2 ? 5 : 12), -Math.cos(k * 0.628) * (k % 2 ? 5 : 12))
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
      const floor = this.sp(this.W / 2, TOP - 22, pl)
      box(ctx, floor.x - 46, floor.y - 5, 92, 10, '#C98A4A', { stroke: C.ink, line: 3, r: 5 })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · ${Math.ceil(left)} s${me.streak > 2 ? ` · streak ${me.streak}` : ''}`, l.x, l.y, 15, { angle: a })
    }
  }
}
