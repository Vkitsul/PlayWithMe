// Both Hands: two lights glide about, one on the left, one on the right. Keep a finger on each of them; time runs only while
// both are covered. They get quicker. The same ways for both players. First to fifteen seconds.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const GOAL = 15, REACH = 38

/** Where the light on `side` (0 left, 1 right) is after t; `s` is where this game's waves begin. */
export function light(side, t, s) {
  // Their own clock, so that they speed up smoothly.
  const u = t + t * t * 0.012, q = s + side * 2.4
  return { x: 105 + side * 168 + 48 * Math.sin(u * 0.9 + q), y: 208 + 100 * Math.sin(u * (side ? 0.62 : 0.74) + q * 1.7) + 34 * Math.sin(u * 1.7 + q * 3) }
}

export class BothHands extends Scene {
  get hint() { return 'A finger on each light, both at once, and follow them · first to fifteen seconds' }

  build() {
    this.s = Math.random() * 6.28
    this.t = 0
    this.p = PLAYERS.map(() => ({ time: 0, hands: new Map(), on: [false, false] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) { this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchMove(id, x, y, pl) { if (this.p[pl].hands.has(id)) this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  tick(dt) {
    this.t += dt
    for (const me of this.p) {
      const was = me.on.every(Boolean)
      me.on = [0, 1].map(k => { const l = light(k, this.t, this.s); return [...me.hands.values()].some(h => Math.hypot(h.x - l.x, h.y - l.y) < REACH) })
      if (me.on.every(Boolean)) me.time += dt
      if (was !== me.on.every(Boolean)) sfx(was ? 'tick' : 'pop')
    }
    const [a, b] = this.p.map(me => me.time)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), both = me.on.every(Boolean), t = this.sp(this.W / 2, 28, pl)
      for (const k of [0, 1]) {
        const l = light(k, this.t, this.s), p = this.sp(l.x, l.y, pl)
        circle(ctx, p.x, p.y, REACH + (both ? Math.sin(this.time * 10) * 3 : 0))
        ctx.fillStyle = both ? 'rgba(255,221,90,0.45)' : me.on[k] ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.16)'
        ctx.fill()
        disc(ctx, p.x, p.y, 25, me.on[k] ? C.yellow : PLAYER_COLOR[pl], 5)
      }
      label(ctx, `You ${me.time.toFixed(1)} s · them ${this.p[1 - pl].time.toFixed(1)} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
