// Speed Skating: push with taps on the left and right of your half, in turn. A push lands best when the last glide is
// just running out, so find the rhythm: too soon is a weak push, too late and you have slowed down. Same side twice
// wobbles. 500 metres; first over the line wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, chequers, label, road, runner, seg } from '../draw.js'

export const DIST = 500, BEST = 0.5, SPREAD = 0.22, KICK = 2.2, DRAG = 0.09, START = 0.4

/** How much of a push counts when it comes `gap` seconds after the last one: 1 in the sweet spot, less either side. */
export const push = gap => Math.max(0.15, Math.exp(-(((gap - BEST) / SPREAD) ** 2)))

export class SpeedSkating extends Scene {
  get hint() { return 'Tap left, right, left… to skate · push as each glide runs out, not faster · same side twice wobbles · 500 m' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, v: 0, last: null, at: -9, q: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1
    if (side === me.last) {
      me.v *= 0.8
      sfx('thud')
      return buzz(15)
    }
    // The first strides from a standstill always count a little.
    me.q = me.v < 2 ? START : push(this.time - me.at)
    me.v += KICK * me.q
    me.last = side
    me.at = this.time
    sfx('tick')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.v = Math.max(0, me.v - DRAG * me.v * me.v * dt * 0.1 - 0.4 * dt)
      me.d += me.v * dt
      if (me.d >= DIST && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], len = this.H - 130
      for (const [x, w, r, who, col] of [[-58, 88, 20, me, pl], [60, 64, 13, this.p[1 - pl], 1 - pl]]) {
        road(ctx, x - w / 2, -86 - len - 20, w, len + 44, '#BFE3FA', { lanes: 0 })
        for (let m = 100; m < DIST; m += 100) seg(ctx, x - w / 2 + 4, -86 - (len * m) / DIST, x + w / 2 - 4, -86 - (len * m) / DIST, m % 200 ? 'rgba(79,125,246,0.35)' : 'rgba(224,54,79,0.45)', 3)
        chequers(ctx, x, -86 - len, w - 5)
        // The skater leans from side to side, carving a groove with every push.
        const side = who.last === null ? 0 : who.last ? 1 : -1, glide = Math.min(1, (this.time - who.at) / 0.5), y = -86 - (who.d / DIST) * len, lean = side * Math.sin(glide * Math.PI)
        if (who.v > 1) for (const s of [-1, 1]) seg(ctx, x + lean * r * 0.5 + s * 7, y + r, x + s * 7 - lean * 4, y + r + 8 + who.v * 1.6, 'rgba(255,255,255,0.9)', 3)
        runner(ctx, x + lean * r * 0.5, y, r, PLAYER_COLOR[col], { angle: lean * 0.35, stride: side * Math.sin(glide * Math.PI) * 1.5 })
      }
      // When to push: the ring fills as the glide runs out.
      const ready = me.v < 2 ? 1 : push(this.time - me.at)
      for (const s of [-1, 1]) {
        const next = me.last === null || (me.last ? 1 : -1) !== s
        box(ctx, s * 134 - 32, -84, 64, 56, C.ink, { r: 18 })
        box(ctx, s * 134 - 32, -88, 64, 56, !next ? '#CFC8BC' : ready > 0.7 ? '#9BE37E' : '#FFF3DE', { stroke: C.ink, line: 3.5, r: 18 })
        label(ctx, s < 0 ? 'L' : 'R', s * 134, -60, 26, { fill: C.ink, outline: null, alpha: next ? 1 : 0.4 })
      }
      box(ctx, -70, -48, 140, 14, C.ink, { r: 7 })
      if (me.q > 0.06) box(ctx, -67, -45, 134 * me.q, 8, me.q > 0.7 ? '#9BE37E' : '#FFC93D', { r: 4 })
      label(ctx, `${Math.round(me.d)} m of ${DIST} · ${Math.round(me.v * 3.6)} km/h`, 0, -20, 15)
    })
  }
}
