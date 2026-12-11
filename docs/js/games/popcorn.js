// Popcorn: kernels pop out of the pot and fall toward you. Drag your bucket left and right to catch the fluffy white
// ones; the burnt brown ones cost two. Both pots pop the same kernels; most points after 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const TIME = 40, GRAV = 260, BUCKET = 46, BURNT = 0.18, LINE = 70

/** The pops: when, which way and how fast, and whether burnt. Same list for both pots. */
export function pops(W, random = Math.random) {
  const out = []
  for (let t = 0.6; t < TIME - 1.5; t += 0.25 + random() * 0.45) out.push({ t, vx: (random() - 0.5) * W * 0.9, vy: 60 + random() * 100, burnt: random() < BURNT })
  return out
}

export class Popcorn extends Scene {
  get hint() { return 'Drag your bucket to catch the white popcorn · burnt brown pieces cost two · 40 seconds' }

  build() {
    this.list = pops(this.W)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, score: 0, next: 0, air: [] }))
    this.clock = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }
  get pot() { return { x: this.W / 2, y: this.H - 40 } }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live) this.p[pl].x = Math.max(BUCKET, Math.min(this.W - BUCKET, this.lp(x, y, pl).x)) }

  tick(dt) {
    this.clock ??= this.time
    const now = this.now
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      while (me.next < this.list.length && this.list[me.next].t <= now) {
        const k = this.list[me.next++]
        me.air.push({ x: this.pot.x, y: this.pot.y, vx: k.vx, vy: k.vy, burnt: k.burnt })
      }
      for (const k of me.air) {
        // Up out of the pot first, then down toward the player's edge.
        k.vy -= GRAV * dt
        k.x += k.vx * dt
        k.y += k.vy * dt
        if (k.x < 10 || k.x > this.W - 10) k.vx *= -1
        if (k.y <= LINE && k.y > LINE - 20 && Math.abs(k.x - me.x) < BUCKET && !k.done) {
          k.done = true
          me.score += k.burnt ? -2 : 1
          sfx(k.burnt ? 'splat' : 'pop')
          if (k.burnt) buzz(20)
        }
      }
      me.air = me.air.filter(k => !k.done && k.y > -20)
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), pot = this.sp(this.pot.x, this.pot.y, pl)
      box(ctx, pot.x - 40, pot.y - 22, 80, 44, '#4A4A5A', { stroke: C.ink, line: 3, r: 10 })
      for (const k of me.air) {
        const p = this.sp(k.x, k.y, pl)
        disc(ctx, p.x, p.y, 8, k.burnt ? '#7A4523' : '#FFF6D6', 2, false)
      }
      const b = this.sp(me.x, LINE - 14, pl)
      box(ctx, b.x - BUCKET, b.y - 22, BUCKET * 2, 44, '#E0364F', { stroke: C.ink, line: 3, r: 8 })
      for (let s = -1; s <= 1; s++) box(ctx, b.x + s * 22 - 6, b.y - 22, 12, 44, C.white, { r: 2 })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.score} · them ${this.p[1 - pl].score} · ${Math.max(0, Math.ceil(TIME - this.now))} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
