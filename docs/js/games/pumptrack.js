// Pump Track: ride your bike over a track of humps without pedalling. Hold going down a hump to push and speed up;
// let go going up, or holding will slow you down. Same track for both of you. First to the end wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, scenery, seg } from '../draw.js'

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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), x0 = -this.field.x - 10, x1 = this.w - this.field.x + 10
      this.facing(ctx, 0, 0, pl, () => scenery(ctx, x0, x1, -this.H, -GROUND + 20, me.x))
      // The track, seen from the side, sliding past the rider.
      ctx.beginPath()
      for (let lx = x0; lx <= x1; lx += 6) {
        const p = this.sp(lx, GROUND + height(me.x - RIDER_X + lx), pl)
        ctx.lineTo(p.x, p.y)
      }
      const r = this.sp(x1, -30, pl), l = this.sp(x0, -30, pl)
      ctx.lineTo(r.x, r.y)
      ctx.lineTo(l.x, l.y)
      ctx.closePath()
      ctx.fillStyle = '#C9773C'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      // Grass along the top, and stones and tufts in the earth that slide by.
      ctx.beginPath()
      for (let lx = x0; lx <= x1; lx += 6) { const p = this.sp(lx, GROUND + height(me.x - RIDER_X + lx) - 5, pl); ctx.lineTo(p.x, p.y) }
      ctx.lineWidth = 7
      ctx.strokeStyle = '#7CC46B'
      ctx.stroke()
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 5
      for (let k = Math.ceil((me.x - RIDER_X) / 46); k * 46 < me.x - RIDER_X + this.W; k++) {
        const lx = k * 46 - me.x + RIDER_X, top = GROUND + height(k * 46), p = this.sp(lx, Math.max(52, top - 28 - ((k * 37) % 40)), pl)
        if (lx > 8 && lx < this.W - 8) disc(ctx, p.x, p.y, 4 + (k % 3) * 2, k % 2 ? '#A85C2A' : '#E0A066', 2, false)
      }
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
      // The bike: two spoked wheels, a frame and the bars, leaning with the slope.
      this.facing(ctx, RIDER_X, h + 12, pl, () => {
        ctx.rotate(-tilt)
        if (me.v > 330) for (const y of [-34, -18, -4]) seg(ctx, -44, y, -62 - (this.time * 90 + y * 7) % 18, y, 'rgba(255,255,255,0.8)', 3.5)
        for (const dx of [-19, 19]) {
          disc(ctx, dx, 0, 12.5, '#FFFDF7', 4.5, false)
          for (let k = 0; k < 3; k++) { const u = me.x / 12 + k * 1.047; seg(ctx, dx - Math.cos(u) * 9, -Math.sin(u) * 9, dx + Math.cos(u) * 9, Math.sin(u) * 9, '#9AA3B8', 2) }
        }
        for (const [w, col] of [[8, C.ink], [4, C.yellow]]) for (const [ax, ay, bx, by] of [[-19, 0, -5, -16], [-5, -16, 13, -16], [13, -16, 19, 0], [-19, 0, 2, 0], [2, 0, 13, -16], [13, -16, 11, -25]]) seg(ctx, ax, ay, bx, by, col, w)
        seg(ctx, 6, -26, 18, -27, C.ink, 5)
      })
      const body = this.sp(RIDER_X, h + (me.id !== null ? 30 : 40), pl)
      blob(ctx, body.x, body.y, 17, PLAYER_COLOR[pl], { angle: a - tilt * 0.6, mood: me.v > 400 ? 'wow' : me.v < 100 ? 'sad' : 'happy' })
      const t = this.sp(this.W / 2, 22, pl), pct = x => Math.min(100, Math.round((100 * x) / LENGTH))
      label(ctx, `${Math.round(me.v / 10)} km/h · you ${pct(me.x)}% · them ${pct(this.p[1 - pl].x)}%`, t.x, t.y, 16, { angle: a })
    }
  }
}
