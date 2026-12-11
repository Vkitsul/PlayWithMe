// Pizza Spin: circle your finger round the dough to stretch it. Every turn makes it bigger, but spin too fast and it
// tears and shrinks. Stretch three pizzas to full size first to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const PIZZAS = 3, START = 40, FULL = 120, GROW = 9, TEAR = 14

/** Radius after turning `turns` (fractions too) at `rate` radians a second; too fast and it tears to two thirds. */
export const stretch = (r, turns, rate) => (rate > TEAR ? Math.max(START, r * 0.66) : Math.min(FULL, r + turns * GROW))

export class PizzaSpin extends Scene {
  get hint() { return 'Circle your finger round the dough to stretch it · too fast and it tears · three full pizzas' }

  build() { this.p = PLAYERS.map(() => ({ done: 0, r: START, id: null, ang: null, t: 0, torn: -9, spin: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  get c() { return { x: this.W / 2, y: 190 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== null) return
    const l = this.lp(x, y, pl)
    Object.assign(me, { id, ang: Math.atan2(l.y - this.c.y, l.x - this.c.x), t: this.time })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || !this.live || this.over || me.done >= PIZZAS) return
    const l = this.lp(x, y, pl), ang = Math.atan2(l.y - this.c.y, l.x - this.c.x)
    if (Math.hypot(l.x - this.c.x, l.y - this.c.y) < 20) return
    let d = ang - me.ang
    d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    const dt = Math.max(1 / 120, this.time - me.t), rate = Math.abs(d) / dt
    Object.assign(me, { ang, t: this.time })
    me.spin += d
    const was = me.r
    me.r = stretch(me.r, Math.abs(d) / (Math.PI * 2), rate)
    if (me.r < was) {
      me.torn = this.time
      sfx('splat')
      buzz(30)
      return
    }
    if (me.r < FULL) return
    me.done++
    me.r = START
    sfx(me.done >= PIZZAS ? 'cheer' : 'pop')
    if (me.done >= PIZZAS) this.finish(pl)
    else this.pop('Pizza!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.25 })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(this.c.x, this.c.y, pl), torn = this.time - me.torn < 0.4
      disc(ctx, c.x, c.y, FULL + 6, 'rgba(36,33,59,0.18)', 0, false)
      disc(ctx, c.x, c.y, me.r, torn ? '#F2C79B' : '#F7DDB0', 4)
      disc(ctx, c.x, c.y, me.r * 0.8, 'rgba(0,0,0,0)', 2, false)
      // Flour specks turn with the dough, so the spin shows.
      for (let k = 0; k < 5; k++) {
        const ang = me.spin + (k * Math.PI * 2) / 5, d = me.r * 0.55
        disc(ctx, c.x + Math.cos(ang) * d, c.y + Math.sin(ang) * d, 3, '#FFFDF7', 0, false)
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, torn ? 'Torn! Gentler' : `Pizza ${Math.min(PIZZAS, me.done + 1)} of ${PIZZAS} · ${Math.round((me.r / FULL) * 100)}%`, t.x, t.y, 17, { angle: a, fill: torn ? '#FFB3BB' : C.white })
    }
  }
}
