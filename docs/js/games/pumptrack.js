// Pump Track: ride your bike over a track of humps without pedalling. Hold going down a hump to push and speed up;
// let go going up, or holding will slow you down. Same track for both of you. First to the end wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'

export const LENGTH = 6000, PUSH = 400, DRAG = 0.35, SLOW = 60, FAST = 520, START = 150, RIDER_X = 120, GROUND = 150

/** The height of the track at x, and its slope (up is positive). */
export const height = x => 35 * Math.sin((2 * Math.PI * x) / 200) + 15 * Math.sin((2 * Math.PI * x) / 330)
export const slope = x => 35 * ((2 * Math.PI) / 200) * Math.cos((2 * Math.PI * x) / 200) + 15 * ((2 * Math.PI) / 330) * Math.cos((2 * Math.PI * x) / 330)

/** Speed after dt seconds: holding on the way down pushes you on, holding on the way up holds you back. */
export function ride(v, x, pumping, dt) {
  const s = slope(x)
  return Math.max(SLOW, Math.min(FAST, v + ((pumping ? -s * PUSH : 0) - DRAG * v) * dt))
}

export class PumpTrack extends Scene {
  get hint() { return 'Hold going down a hump, let go going up · first to the end' }

  build() { this.p = PLAYERS.map(() => ({ x: 0, v: START, id: null })) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    if (this.p[pl].id === null) this.p[pl].id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], hump = Math.floor(me.x / 200)
      me.v = ride(me.v, me.x, me.id !== null, dt)
      me.x += me.v * dt
      if (Math.floor(me.x / 200) !== hump && me.v > 350) sfx('tick')
      if (me.x >= LENGTH) {
        buzz(20)
        return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // The track, seen from the side, sliding past the rider.
      ctx.beginPath()
      for (let lx = 0; lx <= this.W; lx += 6) {
        const p = this.sp(lx, GROUND + height(me.x - RIDER_X + lx), pl)
        lx ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
      }
      const r = this.sp(this.W, 0, pl), l = this.sp(0, 0, pl)
      ctx.lineTo(r.x, r.y)
      ctx.lineTo(l.x, l.y)
      ctx.closePath()
      ctx.fillStyle = '#C9773C'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const end = LENGTH - me.x + RIDER_X
      if (end < this.W) {
        const f = this.sp(end, GROUND + height(LENGTH) + 70, pl), g = this.sp(end, GROUND + height(LENGTH), pl)
        ctx.beginPath()
        ctx.moveTo(f.x, f.y)
        ctx.lineTo(g.x, g.y)
        ctx.stroke()
        disc(ctx, f.x, f.y, 8, C.yellow, 3, false)
      }
      const h = GROUND + height(me.x), tilt = Math.atan(slope(me.x))
      for (const dx of [-18, 18]) {
        const w = this.sp(RIDER_X + dx, h + 12 + dx * Math.tan(tilt), pl)
        disc(ctx, w.x, w.y, 12, '#FFFDF7', 4, false)
      }
      const body = this.sp(RIDER_X, h + (me.id !== null ? 30 : 40), pl)
      blob(ctx, body.x, body.y, 17, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 22, pl), pct = x => Math.min(100, Math.round((100 * x) / LENGTH))
      label(ctx, `${Math.round(me.v / 10)} km/h · you ${pct(me.x)}% · them ${pct(this.p[1 - pl].x)}%`, t.x, t.y, 16, { angle: a })
    }
  }
}
