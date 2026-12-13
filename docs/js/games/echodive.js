// Echo Dive: your submarine sails on by itself through a dark cave. Every ping shows the rock for a moment, then it is dark
// again. Slide up and down to steer by what you remember; a bump stops you. The same cave for both. First one through.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const LENGTH = 3200
const SPEED = 100, PING = 2.3, SUB = 74, STOP = 1

/** The cave at distance d: the middle of the way and half its height. `s` is where its waves begin. */
export function cave(d, s) {
  const u = d / 100, calm = Math.min(1, d / 260)
  return { y: 212 + calm * (66 * Math.sin(u * 0.95 + s) + 30 * Math.sin(u * 1.9 + s * 2.3)), h: 62 - 20 * Math.min(1, d / LENGTH) - 4 * calm }
}

export class EchoDive extends Scene {
  get hint() { return 'Slide up and down to steer · each ping lights up the cave for a moment, so remember it · first one through' }

  build() {
    this.s = Math.random() * 6.28
    this.t = 0
    this.p = PLAYERS.map(() => ({ d: 0, y: cave(0, this.s).y, to: cave(0, this.s).y, stop: 0, id: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].to = Math.max(60, Math.min(364, this.lp(x, y, pl).y)) }

  tick(dt) {
    const was = this.t % PING
    this.t += dt
    if (this.t % PING < was) sfx('tick')
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.over) return
      if (me.stop > 0) { me.stop -= dt; continue }
      me.d += SPEED * dt
      me.y += Math.max(-190 * dt, Math.min(190 * dt, me.to - me.y))
      if (me.d >= LENGTH) return (sfx('cheer'), this.finish(pl))
      const c = cave(me.d, this.s)
      if (Math.abs(me.y - c.y) < c.h - 11) continue
      // Back to the middle of the way, and a moment to get over it.
      Object.assign(me, { y: c.y, to: c.y, stop: STOP })
      sfx('thud')
      buzz(30)
    }
  }

  draw(ctx) {
    const x0 = 14, x1 = this.W - 14, dark = Math.max(0, 1 - ((this.t % PING) / 1.15))
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, 212, pl), see = this.over || !this.live ? 1 : me.stop > 0 ? 0.8 : dark, t = this.sp(this.W / 2, 28, pl)
      ctx.save()
      box(ctx, m.x - (x1 - x0) / 2, m.y - 158, x1 - x0, 316, '#0E2438', { stroke: C.ink, line: 5, r: 18 })
      ctx.clip()
      if (see > 0.02) {
        ctx.globalAlpha = see
        for (const side of [1, -1]) {
          ctx.beginPath()
          for (let x = x0; x <= x1; x += 8) { const c = cave(Math.max(0, me.d + x - SUB), this.s), p = this.sp(x, c.y + side * c.h, pl); ctx[x === x0 ? 'moveTo' : 'lineTo'](p.x, p.y) }
          for (const x of [x1, x0]) { const p = this.sp(x, 212 + side * 170, pl); ctx.lineTo(p.x, p.y) }
          ctx.closePath()
          ctx.fillStyle = '#3E7C8C'
          ctx.fill()
          ctx.lineWidth = 5
          ctx.strokeStyle = '#9DF0E4'
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      const p = this.sp(SUB, me.y, pl), f = pl ? -1 : 1, r = (this.t % PING) * 260
      if (r < 320 && this.live && !this.over) { circle(ctx, p.x, p.y, 18 + r); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(157,240,228,${0.6 * dark})`; ctx.stroke() }
      ctx.restore()
      box(ctx, p.x - 18, p.y - 10, 36, 20, me.stop > 0 ? '#FF8A7A' : C.yellow, { stroke: C.ink, line: 4, r: 10 })
      disc(ctx, p.x + 7 * f, p.y, 5, PLAYER_COLOR[pl], 2.5, false)
      label(ctx, `${Math.ceil((LENGTH - me.d) / 10)} m to go · them ${Math.ceil((LENGTH - this.p[1 - pl].d) / 10)}`, t.x, t.y, 18, { angle: a })
    }
  }
}
