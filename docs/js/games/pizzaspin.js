// Pizza Spin: circle your finger round the dough to stretch it. Every turn makes it bigger, but spin too fast and it
// tears and shrinks. Stretch three pizzas to full size first to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const PIZZAS = 3, START = 40, FULL = 120, GROW = 9, TEAR = 14

/** Radius after turning `turns` (fractions too) at `rate` radians a second; too fast and it tears to two thirds. */
export const stretch = (r, turns, rate) => (rate > TEAR ? Math.max(START, r * 0.66) : Math.min(FULL, r + turns * GROW))

export class PizzaSpin extends Scene {
  get hint() { return 'Circle your finger round the dough to stretch it · too fast and it tears · three full pizzas' }

  build() { this.p = PLAYERS.map(() => ({ done: 0, r: START, id: null, ang: null, t: 0, torn: -9, spin: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'kitchen')
    // A floured wooden peel under each pizza, its handle to the side.
    for (const pl of PLAYERS) this.facing(ctx, this.c.x, this.c.y, pl, () => {
      const r = Math.min(FULL + 9, this.H - this.c.y - 6)
      box(ctx, 100, -13, this.W / 2 - 108, 26, '#C98A4A', { stroke: C.ink, line: 4, r: 12 })
      box(ctx, -r, -r, r * 2, r * 2, '#E2AC68', { stroke: C.ink, line: 4.5, r: r * 0.9 })
      for (const y of [-70, -30, 10, 50, 85]) seg(ctx, -Math.sqrt(r * r - y * y) + 22, y, Math.sqrt(r * r - y * y) - 22, y, 'rgba(138,82,48,0.35)', 3)
    })
  }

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
      const me = this.p[pl], a = this.angle(pl), torn = this.time - me.torn < 0.4, u = (me.r - START) / (FULL - START), r = me.r
      const c = this.sp(this.c.x, this.c.y, pl)
      circle(ctx, c.x, c.y, FULL)
      ctx.setLineDash([9, 10])
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.yellow
      ctx.stroke()
      ctx.setLineDash([])
      this.facing(ctx, this.c.x, this.c.y, pl, () => {
        ctx.rotate(-me.spin)
        // The dough wobbles; sauce, cheese and toppings come as it grows.
        ctx.beginPath()
        for (let k = 0; k <= 28; k++) {
          const t = (k * Math.PI) / 14, e = r + Math.sin(t * 5) * 2.5 + (torn ? Math.sin(t * 9) * 7 : 0)
          ctx.lineTo(Math.cos(t) * e, Math.sin(t) * e)
        }
        ctx.closePath()
        ctx.fillStyle = torn ? '#E9B987' : '#F7DDB0'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (u > 0.2) disc(ctx, 0, 0, r * 0.82 * Math.min(1, u * 2), '#E0533A', 0, false)
        if (u > 0.45) disc(ctx, 0, 0, r * 0.72 * Math.min(1, u * 1.4), '#FFD56A', 0, false)
        for (let k = 0; k < 9; k++) {
          const t = k * 2.4, d = r * (0.2 + (k % 3) * 0.2)
          if (u > 0.5 + k * 0.05) k % 3 === 2 ? box(ctx, Math.cos(t) * d - 6, Math.sin(t) * d - 4, 12, 8, '#4FAE5A', { stroke: C.ink, line: 2, r: 4 }) : disc(ctx, Math.cos(t) * d, Math.sin(t) * d, 8, '#C9353F', 2.5, false)
          else if (u <= 0.45) disc(ctx, Math.cos(t) * d, Math.sin(t) * d, 3, '#FFFDF7', 0, false)
        }
        if (torn) for (const t of [0.4, 2.3, 4.4]) seg(ctx, Math.cos(t) * r * 0.4, Math.sin(t) * r * 0.4, Math.cos(t) * r, Math.sin(t) * r, C.ink, 4)
      })
      // The pizzas already made.
      for (let k = 0; k < PIZZAS; k++) this.facing(ctx, this.W / 2 + (k - 1) * 28, 56, pl, () => {
        disc(ctx, 0, 0, 10, k < me.done ? '#FFD56A' : 'rgba(255,255,255,0.45)', 3, false)
        if (k < me.done) for (const [x, y] of [[-3, -3], [4, 0], [-1, 5]]) disc(ctx, x, y, 2.2, '#C9353F', 0, false)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, torn ? 'Torn! Gentler' : `Pizza ${Math.min(PIZZAS, me.done + 1)} of ${PIZZAS} · them ${this.p[1 - pl].done}`, t.x, t.y, 17, { angle: a, fill: torn ? '#FFB3BB' : C.white })
    }
  }
}
