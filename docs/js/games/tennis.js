// Tennis: let the ball bounce once on your side, then swipe from it towards the other court to hit it back; the
// swipe sets the direction and the length. It must land inside their court. A ball that bounces twice on your side,
// or one you hit out, is their point. You serve the same way. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, racket, runner, seg } from '../draw.js'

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
    this.run = PLAYERS.map(() => ({ x: this.W / 2, y: 44, hit: -9 }))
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
    const deep = (this.h / 2 - 30) * 0.55
    for (const y of [this.midY - deep, this.midY + deep]) seg(ctx, SIDE + 34, y, this.w - SIDE - 34, y, 'rgba(255,255,255,0.8)', 3)
    for (const x of [SIDE + 34, this.w - SIDE - 34]) seg(ctx, x, 32, x, this.h - 32, 'rgba(255,255,255,0.8)', 3)
    seg(ctx, this.w / 2, this.midY - deep, this.w / 2, this.midY + deep, 'rgba(255,255,255,0.8)', 3)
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
    this.run[pl].hit = this.time
    this.spark(b.x, b.y - b.z * 0.5, 0.5)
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

  /** Each player runs along the base line to where the ball is heading, racket in hand. */
  player(ctx, pl) {
    const b = this.b, me = this.run[pl], coming = b && !b.waiting && b.by !== pl, l = b ? this.lp(b.x, b.y, pl) : null
    const want = l && (coming || (b.waiting && b.by === pl)) ? { x: l.x - 30, y: coming ? Math.max(40, Math.min(150, l.y - 34)) : 44 } : { x: this.W / 2, y: 44 }
    const dx = want.x - me.x, dy = want.y - me.y
    me.x += dx * 0.09
    me.y += dy * 0.09
    this.facing(ctx, me.x, me.y, pl, () => {
      const age = this.time - me.hit, swing = age < 0.3 ? Math.sin((age / 0.3) * Math.PI) * 1.9 : 0
      ctx.save()
      ctx.translate(20, 0)
      ctx.rotate(0.75 - swing)
      racket(ctx)
      ctx.restore()
      runner(ctx, 0, 0, 21, PLAYER_COLOR[pl], { stride: Math.hypot(dx, dy) > 8 ? this.time * 16 : 0 })
    })
  }

  draw(ctx) {
    const b = this.b
    // The net, standing across the middle.
    const x0 = SIDE - 12, x1 = this.w - SIDE + 12, y = this.midY
    ctx.fillStyle = 'rgba(36,33,59,0.2)'
    ctx.fillRect(x0, y + 2, x1 - x0, 13)
    box(ctx, x0, y - 9, x1 - x0, 18, 'rgba(36,33,59,0.55)', { r: 3 })
    for (let x = x0 + 8; x < x1; x += 10) seg(ctx, x, y - 8, x, y + 8, 'rgba(255,255,255,0.45)', 1.5)
    seg(ctx, x0, y, x1, y, C.white, 4)
    for (const x of [x0, x1]) disc(ctx, x, y, 7, '#FFC93D', 3)
    for (const pl of PLAYERS) {
      this.player(ctx, pl)
      const t = this.sp(this.W / 2, 12, pl), go = this.hittable(pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]}`, t.x, t.y, 16, { angle: this.angle(pl) })
      if (!go) continue
      const q = this.sp(this.W / 2, 200, pl)
      label(ctx, b.waiting ? 'Swipe to serve!' : 'Swipe!', q.x, q.y, 26 + Math.sin(this.time * 12) * 1.5, { angle: this.angle(pl), fill: C.yellow })
    }
    if (!b) return
    const by = b.y - b.z * 0.5
    circle(ctx, b.x, b.y, 8)
    ctx.fillStyle = 'rgba(36,33,59,0.3)'
    ctx.fill()
    if (!b.waiting) for (let k = 3; k; k--) {
      circle(ctx, b.x - b.vx * k * 0.018, by - b.vy * k * 0.018, 10 - k * 2)
      ctx.fillStyle = `rgba(216,242,74,${0.5 - k * 0.12})`
      ctx.fill()
    }
    disc(ctx, b.x, by, 11 + b.z * 0.03, '#D8F24A', 3)
    if (this.hittable(0) || this.hittable(1)) {
      circle(ctx, b.x, by, REACH * 0.6 + Math.sin(this.time * 8) * 3)
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.white
      ctx.stroke()
    }
  }
}
