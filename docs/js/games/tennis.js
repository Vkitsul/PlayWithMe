// Tennis: let the ball bounce once on your side, then swipe from it towards the other court to hit it back; the
// swipe sets the direction and the length. It must land inside their court. A ball that bounces twice on your side,
// or one you hit out, is their point. You serve the same way. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 7, G = 900, REACH = 62, SIDE = 30, BOUNCE = 0.62

/** Speed for a shot from (x, y) landing at (tx, ty): flight time grows with the distance. */
export function shot(x, y, tx, ty) {
  const dist = Math.hypot(tx - x, ty - y), t = 0.5 + dist / 1000
  return { vx: (tx - x) / t, vy: (ty - y) / t, vz: (G * t) / 2 }
}

export class Tennis extends Scene {
  get hint() { return 'Let it bounce once, then swipe from the ball towards their court · land it inside · first to seven' }

  build() {
    this.score = [0, 0]
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) {
    const p = this.sp(this.W / 2, 70, pl)
    this.b = { x: p.x, y: p.y, z: 30, vx: 0, vy: 0, vz: 0, by: pl, bounces: 0, waiting: true }
    this.server = pl
    this.swing = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    box(ctx, SIDE, 30, this.w - 2 * SIDE, this.h - 60, '#C9774A', { stroke: C.white, line: 4, r: 4 })
    seg(ctx, SIDE, this.midY, this.w - SIDE, this.midY, C.white, 6)
    seg(ctx, this.w / 2, 30, this.w / 2, this.h - 30, 'rgba(255,255,255,0.5)', 2)
  }

  side(y) { return y > this.midY ? 0 : 1 }
  inCourt(x, y) { return x > SIDE && x < this.w - SIDE && y > 30 && y < this.h - 30 }

  point(pl, why) {
    this.score[pl]++
    sfx('cheer')
    buzz(20)
    this.pop(why, { players: PLAYERS, size: 28, color: PLAYER_COLOR[pl], hold: 0.5 })
    this.b = null
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1, () => this.serve(1 - this.server))
  }

  /** Can `pl` hit the ball now: their serve, or after one bounce on their side. */
  hittable(pl) {
    const b = this.b
    if (!b) return false
    if (b.waiting) return b.by === pl
    return b.by !== pl && b.bounces === 1 && this.side(b.y) === pl
  }

  touchDown(id, x, y, pl) {
    const b = this.b
    if (!this.live || this.over || !this.hittable(pl)) return
    if (Math.hypot(b.x - x, b.y - b.z * 0.5 - y) < REACH) this.swing = { id, pl, x, y }
  }

  touchUp(id, x, y, pl) {
    const s = this.swing, b = this.b
    if (s?.id !== id || !b || !this.hittable(pl)) return
    this.swing = null
    const dx = x - s.x, dy = y - s.y, toward = pl === 0 ? -dy : dy
    if (toward < 25) return
    // A longer swipe sends it deeper; aim lands where the swipe points, scaled up.
    const tx = b.x + dx * 2.6, ty = b.y + dy * 2.6
    Object.assign(b, shot(b.x, b.y, tx, ty), { by: pl, bounces: 0, waiting: false, z: Math.max(b.z, 20) })
    sfx('hit')
    buzz(10)
  }

  tick(dt) {
    const b = this.b
    if (!b || b.waiting) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.vz -= G * dt
    b.z += b.vz * dt
    if (b.z <= 0) {
      b.z = 0
      b.vz = Math.abs(b.vz) * BOUNCE
      b.bounces++
      sfx('tick')
      const other = 1 - b.by
      // First bounce: it must be in their court.
      if (b.bounces === 1 && (!this.inCourt(b.x, b.y) || this.side(b.y) !== other)) return this.point(other, 'Out!')
      if (b.bounces === 2) return this.point(b.by, 'Point!')
    }
    if (b.y < -40 || b.y > this.h + 40 || b.x < -40 || b.x > this.w + 40) this.point(b.bounces ? b.by : 1 - b.by, b.bounces ? 'Point!' : 'Out!')
  }

  draw(ctx) {
    const b = this.b
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.sp(this.W / 2, 40, pl)
      blob(ctx, me.x, me.y, 18, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 100, pl)
      label(ctx, `${this.score[pl]} – ${this.score[1 - pl]}${this.hittable(pl) ? ' · swipe!' : ''}`, t.x, t.y, 17, { angle: a, fill: this.hittable(pl) ? C.yellow : C.white })
    }
    if (!b) return
    disc(ctx, b.x, b.y, 8, 'rgba(36,33,59,0.3)', 0, false)
    disc(ctx, b.x, b.y - b.z * 0.5, 10, '#D8F24A', 2.5)
    if (this.hittable(0) || this.hittable(1)) {
      ctx.beginPath()
      ctx.arc(b.x, b.y - b.z * 0.5, REACH * 0.6 + Math.sin(this.time * 8) * 3, 0, Math.PI * 2)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.stroke()
    }
  }
}
