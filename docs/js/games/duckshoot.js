// Duck Shoot: tin ducks ride a track across the middle. Tap your side to squirt water straight ahead from there;
// it takes a moment to arrive, so aim ahead of the duck. Ducks are 1 point, golden ducks 3, and hitting a skunk
// costs 2. Most points when the time runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const TIME = 45, COOL = 0.35, FLY = 0.3, HIT = 24
const KINDS = [{ pts: 1, c: '#FFC93D' }, { pts: 1, c: '#FFC93D' }, { pts: 1, c: '#FFC93D' }, { pts: 3, c: '#FF8F3A' }, { pts: -2, c: '#555A6E' }]

/** The duck at screen x `x`, if one is close enough. */
export const target = (ducks, x) => ducks.filter(d => !d.down && Math.abs(d.x - x) < HIT).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null

export class DuckShoot extends Scene {
  get hint() { return 'Tap to squirt straight ahead · aim ahead of the duck · gold is 3, skunks cost 2' }

  build() {
    this.ducks = []
    this.jets = []
    this.score = [0, 0]
    this.ready = [0, 0]
    this.left = TIME
    this.next = 0
    this.dir = 1
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    box(ctx, this.field.x, this.midY - 34, this.w - this.field.x * 2, 68, '#2A6FB0', { stroke: C.ink, line: 4 })
    box(ctx, this.field.x, this.midY - 4, this.w - this.field.x * 2, 8, '#1F5487')
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.ready[pl]) return
    this.ready[pl] = this.time + COOL
    this.jets.push({ pl, x, t0: this.time })
    sfx('splash')
    buzz(5)
  }

  tick(dt) {
    const speed = 110 + (TIME - this.left) * 2.5
    if (this.time > this.next) {
      // Ducks arrive from alternating ends now and then.
      if (Math.random() < 0.15) this.dir = -this.dir
      const k = KINDS[Math.floor(Math.random() * KINDS.length)]
      this.ducks.push({ x: this.dir > 0 ? -20 : this.w + 20, v: this.dir * speed, ...k, down: 0 })
      this.next = this.time + 0.55 + Math.random() * 0.5
    }
    for (const d of this.ducks) d.x += d.v * dt
    this.ducks = this.ducks.filter(d => d.x > -40 && d.x < this.w + 40 && (!d.down || this.time - d.down < 0.6))
    for (const j of this.jets.filter(j => this.time - j.t0 >= FLY)) {
      this.jets.splice(this.jets.indexOf(j), 1)
      const d = target(this.ducks, j.x)
      if (!d) continue
      d.down = this.time
      this.score[j.pl] += d.pts
      sfx(d.pts > 0 ? (d.pts > 1 ? 'big' : 'pop') : 'splat')
      buzz(d.pts > 0 ? 10 : 30)
      this.pop(d.pts > 0 ? `+${d.pts}` : `${d.pts}`, { players: [j.pl], size: 26, color: d.pts > 0 ? C.yellow : '#FFB3BB', hold: 0.1, at: { x: this.W / 2, y: this.H * 0.7 } })
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.score
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const y = this.midY
    for (const d of this.ducks) {
      const fall = d.down ? Math.min(1, (this.time - d.down) / 0.3) : 0
      ctx.save()
      ctx.translate(d.x, y)
      ctx.scale(Math.sign(d.v) || 1, 1 - fall * 0.85)
      if (d.pts < 0) {
        disc(ctx, 0, 0, 17, d.c, 3)
        box(ctx, -3, -16, 6, 30, C.white, { r: 3 })
      } else {
        disc(ctx, -2, 4, 16, d.c, 3)
        disc(ctx, 12, -10, 10, d.c, 3)
        box(ctx, 19, -11, 10, 6, '#FF8F3A', { stroke: C.ink, line: 2, r: 3 })
        disc(ctx, 14, -12, 2.5, C.ink, 0)
      }
      ctx.restore()
    }
    for (const j of this.jets) {
      const k = Math.min(1, (this.time - j.t0) / FLY), from = this.sp(this.W / 2, 0, j.pl)
      const y0 = from.y, y1 = y0 + (y - y0) * k
      seg(ctx, j.x, y0 + (y1 - y0) * 0.6, j.x, y1, '#7CC4F0', 8)
    }
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `${this.score[pl]}`, t.x, t.y, 26, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 34)
  }
}
