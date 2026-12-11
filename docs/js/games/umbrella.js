// Umbrella: your little blob wanders about in the rain; drag to hold the umbrella over it. The wind tilts the rain,
// so hold it upwind. The same rain, wind and wandering for both; the rain gets heavier. After 40 seconds the drier
// blob wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const TIME = 40, FALL = 260, HEAD = 62, CANOPY = 150, WIDE = 44, BODY = 18

/** Where a drop dropped at x0 is at height y, with wind w (sideways speed per fall speed). */
export const dropX = (x0, top, y, w) => x0 + ((top - y) * w)

export class Umbrella extends Scene {
  get hint() { return 'Drag to hold the umbrella over your blob · the wind tilts the rain · the drier blob wins' }

  build() {
    this.drops = []
    this.wet = [0, 0]
    this.brolly = [this.W / 2, this.W / 2]
    this.walker = { x: this.W / 2, to: this.W / 2 }
    this.wind = 0
    this.windTo = 0
    this.spawn = 0
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) { this.brolly[pl] = Math.max(30, Math.min(this.W - 30, this.lp(x, y, pl).x)) }
  touchMove(id, x, y, pl) { this.touchDown(id, x, y, pl) }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0, top = this.H - 10
    if (t >= TIME) {
      const [a, b] = this.wet
      return this.finish(a === b ? null : a < b ? 0 : 1)
    }
    // The blob strolls to a new spot now and then; the wind turns now and then.
    const w = this.walker
    if (Math.abs(w.to - w.x) < 2) w.to = 40 + Math.random() * (this.W - 80)
    w.x += Math.sign(w.to - w.x) * Math.min(Math.abs(w.to - w.x), 45 * dt)
    if (Math.random() < dt / 4) this.windTo = (Math.random() - 0.5) * 1.6
    this.wind += (this.windTo - this.wind) * Math.min(1, dt)
    if ((this.spawn -= dt) <= 0) {
      this.spawn = Math.max(0.06, 0.3 - t * 0.006)
      // Drops start where they would land around the blob, give or take.
      const land = w.x + (Math.random() - 0.5) * 220
      this.drops.push({ x0: land - (top - HEAD) * this.wind, y: top, w: this.wind, hit: [false, false] })
    }
    let splash = false
    for (const d of this.drops) {
      const y0 = d.y
      d.y -= FALL * dt
      for (const pl of PLAYERS) {
        if (d.hit[pl]) continue
        // Through the canopy height: stopped if under the umbrella.
        if (y0 >= CANOPY && d.y < CANOPY && Math.abs(dropX(d.x0, top, CANOPY, d.w) - this.brolly[pl]) < WIDE) d.hit[pl] = 'brolly'
        else if (y0 >= HEAD && d.y < HEAD && Math.abs(dropX(d.x0, top, HEAD, d.w) - w.x) < BODY) {
          d.hit[pl] = 'blob'
          this.wet[pl]++
          splash = true
        }
      }
    }
    if (splash) sfx('splash')
    this.drops = this.drops.filter(d => d.y > 20)
  }

  draw(ctx) {
    const top = this.H - 10
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      for (const d of this.drops) {
        if (d.hit[pl]) continue
        const x = dropX(d.x0, top, d.y, d.w), p = this.sp(x, d.y, pl), q = this.sp(x - d.w * 12, d.y + 12, pl)
        seg(ctx, p.x, p.y, q.x, q.y, '#7CC4F0', 3)
      }
      const b = this.sp(this.walker.x, 40, pl)
      blob(ctx, b.x, b.y, 22, PLAYER_COLOR[pl], { angle: a, mood: this.wet[pl] > 10 ? 'sad' : undefined })
      // The umbrella: a dome with a handle down to the blob's height.
      const u = this.sp(this.brolly[pl], CANOPY, pl), h = this.sp(this.brolly[pl], 70, pl)
      seg(ctx, u.x, u.y, h.x, h.y, C.ink, 4)
      ctx.save()
      ctx.translate(u.x, u.y)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.arc(0, 0, WIDE, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
      const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0)), l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Wet ${this.wet[pl]} · them ${this.wet[1 - pl]} · ${Math.ceil(left)} s`, l.x, l.y, 15, { angle: a })
    }
  }
}
