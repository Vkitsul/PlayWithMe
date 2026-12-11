// Flying Disc: swipe forward to throw the disc over to the other side; tap it to catch it in your half, then throw it
// back. Let it fly past your edge and they score; throw it out at the sides and you give them the point. Hold it more
// than three seconds and the point goes over too. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'

export const GOAL = 7, CATCH = 44, HOLD = 3, MIN = 380, MAX = 950, CURVE = 1.4

export class FlyingDisc extends Scene {
  get hint() { return 'Swipe forward to throw · tap the disc to catch it in your half · first to seven' }

  build() {
    this.score = [0, 0]
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) {
    this.holder = pl
    this.since = this.time
    const p = this.sp(this.W / 2, 70, pl)
    this.d = { x: p.x, y: p.y, vx: 0, vy: 0, ax: 0, from: pl }
    this.swipe = null
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  point(pl, why) {
    this.score[pl]++
    sfx('cheer')
    buzz(20)
    this.pop(why, { players: PLAYERS, size: 28, color: PLAYER_COLOR[pl], hold: 0.5 })
    this.holder = -1
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1, () => this.serve(1 - pl))
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    if (this.holder === pl) return void (this.swipe = { id, x, y, t: this.time })
    const d = this.d
    // Catch: the disc must be on the way to you and in your half.
    if (this.holder === null && d.from !== pl && Math.hypot(d.x - x, d.y - y) < CATCH && (pl === 0 ? d.y > this.midY : d.y < this.midY)) {
      this.holder = pl
      this.since = this.time
      d.vx = d.vy = d.ax = 0
      d.from = pl
      sfx('pop')
      buzz(10)
    }
  }

  touchUp(id, x, y, pl) {
    const s = this.swipe
    if (s?.id !== id || this.holder !== pl || this.over) return
    this.swipe = null
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
    if (dy < 30) return
    const speed = Math.max(MIN, Math.min(MAX, len / Math.max(0.05, this.time - s.t)))
    const o = this.sp(0, 0, pl), f = this.sp((dx / len) * speed, (dy / len) * speed, pl)
    const d = this.d
    d.vx = f.x - o.x
    d.vy = f.y - o.y
    // The disc bends back the way it came across: thrown sideways, it curls in.
    d.ax = -d.vx * CURVE
    d.from = pl
    this.holder = null
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    const d = this.d
    if (this.holder === null) {
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vx += d.ax * dt
      const to = 1 - d.from
      if (d.x < 10 || d.x > this.w - 10) return this.point(to, 'Out!')
      if (to === 0 ? d.y > this.h + 20 : d.y < -20) return this.point(d.from, 'Point!')
    } else if (this.holder >= 0) {
      if (this.time - this.since > HOLD) return this.point(1 - this.holder, 'Too slow!')
    }
  }

  draw(ctx) {
    const d = this.d
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.sp(this.W / 2, 40, pl)
      blob(ctx, me.x, me.y, 20, PLAYER_COLOR[pl], { angle: a, mood: this.holder === pl ? 'happy' : undefined })
      const t = this.sp(this.W / 2, 100, pl)
      label(ctx, `${this.score[pl]} – ${this.score[1 - pl]}${this.holder === pl ? ` · throw! ${Math.max(0, HOLD - (this.time - this.since)).toFixed(1)}` : ''}`, t.x, t.y, 17, { angle: a })
    }
    if (this.holder !== -1) {
      disc(ctx, d.x, d.y, 18, '#FFC93D', 3.5)
      disc(ctx, d.x, d.y, 9, '#FFE08A', 0, false)
    }
  }
}
