// Barbecue: sausages land on your grill. The side facing down cooks; tap a sausage to turn it over. Once both sides
// are golden, tap it once more to serve it: two points if neither side has gone dark, one if it has. Leave a side on
// too long and it burns: the sausage is lost and costs a point. Both grills get the same sausages; most points after 45 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'

export const SPOTS = 6, GOLD = 0.7, DARK = 1, BURNT = 1.15, TIME = 45

/** The order the sausages arrive in: how fast each cooks (a side turns golden in about 2 to 3.5 seconds). */
export const batch = (random = Math.random) => Array.from({ length: 60 }, () => 0.2 + random() * 0.2)

/** A tap on a sausage: 'serve' once both sides are golden, otherwise 'flip'. */
export const tap = s => (s.side.every(v => v >= GOLD) ? 'serve' : 'flip')
/** Points for serving: two when both sides are golden but not dark. */
export const worth = s => (s.side.every(v => v <= DARK) ? 2 : 1)

const tone = v => (v < 0.35 ? '#F2A7A0' : v < GOLD ? '#E08A6A' : v < DARK ? '#B8643A' : '#5A3A2A')

export class Barbecue extends Scene {
  get hint() { return 'Tap to turn a sausage over · both sides golden? tap to serve · not dark is two points · burnt costs one' }

  build() {
    this.list = batch()
    this.p = PLAYERS.map(() => ({ grill: Array(SPOTS).fill(null), next: 0, pts: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  spot(k) { return { x: this.W / 2 + ((k % 3) - 1) * 112, y: 130 + Math.floor(k / 3) * 110 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl)
    const k = me.grill.findIndex((s, j) => s && Math.abs(this.spot(j).x - l.x) < 52 && Math.abs(this.spot(j).y - l.y) < 40)
    if (k < 0) return
    const s = me.grill[k]
    if (tap(s) === 'serve') {
      const got = worth(s)
      me.grill[k] = null
      me.pts += got
      sfx(got > 1 ? 'cheer' : 'pop')
      buzz(8)
      return this.pop(got > 1 ? 'Perfect +2' : '+1', { players: [pl], size: 26, color: C.yellow, hold: 0.1 })
    }
    s.down = 1 - s.down
    s.flipT = this.time
    sfx('tick')
  }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.grill.forEach((s, k) => {
        if (!s) {
          // An empty spot gets the next sausage after a short wait; both grills take them in the same order.
          if (t > 1 + k * 0.4) me.grill[k] = { rate: this.list[me.next++ % this.list.length], side: [0, 0], down: 0, flipT: -9 }
          return
        }
        s.side[s.down] += s.rate * dt
        if (s.side[s.down] < BURNT) return
        me.grill[k] = null
        me.pts--
        sfx('splat')
        const p = this.sp(this.spot(k).x, this.spot(k).y, pl)
        this.puff(p.x, p.y, '#555', 8, 4)
        this.pop('Burnt!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.2 })
      })
    }
    if (t >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.pts)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0))
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const g = this.sp(this.W / 2, 185, pl)
      box(ctx, g.x - 180, g.y - 105, 360, 210, '#3A3A48', { stroke: C.ink, line: 4, r: 16 })
      for (let k = -4; k <= 4; k++) box(ctx, g.x - 170, g.y + k * 22 - 2, 340, 4, '#6A6A7A', { r: 2 })
      me.grill.forEach((s, k) => {
        if (!s) return
        const p = this.sp(this.spot(k).x, this.spot(k).y, pl), up = s.side[1 - s.down], hop = Math.max(0, 1 - (this.time - s.flipT) / 0.25)
        ctx.save()
        ctx.translate(p.x, p.y - hop * 10)
        ctx.rotate(a)
        box(ctx, -40, -14, 80, 28, tone(up), { stroke: C.ink, line: 3, r: 14 })
        // A thin strip shows the side underneath.
        box(ctx, -30, 8, 60, 5, tone(s.side[s.down]), { r: 3 })
        if (tap(s) === 'serve') box(ctx, -40, -14, 80, 28, 'rgba(255,233,140,0.35)', { stroke: C.yellow, line: 3, r: 14 })
        ctx.restore()
      })
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · ${Math.ceil(left)} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
