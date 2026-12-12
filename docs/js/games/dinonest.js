// Dino Nest: three eggs and one warm dinosaur. Drag her from egg to egg: the one she sits on warms up, the others cool. An
// egg grows best while it is neither cold nor hot, in the green part of its bar. The same wind cools both nests.
// First to hatch all three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const EGGS = 3, HATCH = 16, BAND = [0.4, 0.85], WARM = 0.42, PACE = 560, SLOW = 0.1
const GAP = 112, NEST = 110, NEAR = 34

/** How fast egg i cools, per second: the wind turns from one to another. */
export const cooling = (i, t) => 0.085 + 0.04 * Math.sin(t * 0.7 + i * 2.1)

export class DinoNest extends Scene {
  get hint() { return 'Sit on an egg to warm it, between two to let them cool · bars in the green · first to hatch all three' }

  build() {
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ x: this.W / 2, to: this.W / 2, id: null, eggs: Array.from({ length: EGGS }, () => ({ heat: 0.6, grown: 0 })) }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  x(i) { return this.W / 2 + (i - (EGGS - 1) / 2) * GAP }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.to = Math.max(40, Math.min(this.W - 40, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.x += Math.max(-PACE * dt, Math.min(PACE * dt, me.to - me.x))
      me.eggs.forEach((e, i) => {
        if (e.grown >= HATCH) return
        e.heat = Math.max(0, Math.min(1, e.heat + (Math.abs(me.x - this.x(i)) < NEAR ? WARM : -cooling(i, this.time - this.t0)) * dt))
        e.grown += dt * (e.heat < BAND[0] || e.heat > BAND[1] ? SLOW : 1)
        if (e.grown < HATCH) return
        const p = this.sp(this.x(i), NEST, pl)
        this.puff(p.x, p.y, C.cream, 16, 9)
        sfx('pop')
        buzz(12)
      })
      if (me.eggs.every(e => e.grown >= HATCH)) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.eggs.forEach((e, i) => {
        const p = this.sp(this.x(i), NEST, pl)
        if (e.grown >= HATCH) return blob(ctx, p.x, p.y, 20, '#7BD88F', { angle: a })
        this.local(ctx, pl, () => {
          const x = this.x(i), w = 84, f = v => x - w / 2 + v * w
          box(ctx, x - 40, NEST - 34, 80, 20, '#B9794A', { stroke: C.ink, line: 4, r: 10 })
          ctx.beginPath()
          ctx.ellipse(x, NEST, 22, 28, 0, 0, Math.PI * 2)
          ctx.fillStyle = e.heat < BAND[0] ? '#CFE6FF' : e.heat > BAND[1] ? '#FFB3A0' : '#FFF6E4'
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
          box(ctx, f(0) - 3, 252, w + 6, 20, C.ink, { r: 8 })
          box(ctx, f(0), 255, w, 14, '#8FC7FF', { r: 5 })
          box(ctx, f(BAND[0]), 255, (BAND[1] - BAND[0]) * w, 14, '#57C84D')
          box(ctx, f(BAND[1]), 255, (1 - BAND[1]) * w, 14, '#FF7A6B', { r: 5 })
          box(ctx, f(e.heat) - 4, 249, 8, 26, C.white, { stroke: C.ink, line: 3, r: 4 })
        })
        const q = this.sp(this.x(i), 292, pl)
        label(ctx, `${Math.floor((e.grown / HATCH) * 100)}%`, q.x, q.y, 18, { angle: a })
      })
      const m = this.sp(me.x, NEST + 66, pl)
      blob(ctx, m.x, m.y, 32, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 24, pl), out = q => q.eggs.filter(e => e.grown >= HATCH).length
      label(ctx, `Hatched ${out(me)} of ${EGGS} · them ${out(this.p[1 - pl])}`, t.x, t.y, 17, { angle: a })
    }
  }
}
