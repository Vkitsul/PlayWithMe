// Badminton: the shuttle flies across the net in an arc. Tap it on your side before it lands to hit it back: tap it
// while it is still high and you smash it back fast, tap it low and it floats. Let it land and the point is theirs.
// First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const GOAL = 7, REACH = 60, LATE = 0.55

/** Flight time of a return hit at progress t of the incoming arc: early (high) hits fly fast. */
export const flight = t => 0.7 + (t - LATE) * 1.6

export class Badminton extends Scene {
  get hint() { return 'Tap the shuttle on your side before it lands · hit it high for a smash · first to seven' }

  build() {
    this.points = [0, 0]
    this.shot = null
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) {
    this.server = pl
    this.shot = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    seg(ctx, 10, this.midY, this.w - 10, this.midY, '#FFFDF7', 6)
    for (let x = 14; x < this.w - 10; x += 12) seg(ctx, x, this.midY - 5, x, this.midY + 5, 'rgba(36,33,59,0.5)', 1)
  }

  /** A random landing spot in a player's half, in screen terms. */
  target(pl) { return this.sp(40 + Math.random() * (this.W - 80), 90 + Math.random() * (this.H - 170), pl) }

  hit(pl, from, time) {
    this.shot = { from, to: this.target(1 - pl), t0: this.time, T: time, by: pl }
    sfx('hit')
    buzz(10)
  }

  where() {
    const s = this.shot, t = Math.min(1, (this.time - s.t0) / s.T)
    return { t, x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t, z: Math.sin(t * Math.PI) * 70 }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    if (!this.shot) {
      if (pl === this.server) this.hit(pl, this.sp(this.W / 2, 70, pl), 1.3)
      return
    }
    const w = this.where()
    if (this.shot.by === pl || w.t < LATE || Math.hypot(w.x - x, w.y - w.z - y) > REACH) return
    this.hit(pl, { x: w.x, y: w.y }, flight(w.t))
  }

  tick() {
    if (!this.shot || this.over) return
    if (this.where().t < 1) return
    const by = this.shot.by
    this.points[by]++
    sfx('thud')
    this.pop(`${this.points[0]} – ${this.points[1]}`, { players: PLAYERS, size: 34, color: PLAYER_COLOR[by], hold: 0.4 })
    if (this.points[by] >= GOAL) return this.finish(by)
    this.serve(1 - by)
  }

  draw(ctx) {
    if (this.shot) {
      const w = this.where()
      disc(ctx, w.x, w.y, 7, 'rgba(36,33,59,0.3)', 0)
      disc(ctx, this.shot.to.x, this.shot.to.y, 14, 'rgba(255,255,255,0.15)', 0)
      disc(ctx, w.x, w.y - w.z, 9, '#FFFFFF', 2.5)
      disc(ctx, w.x, w.y - w.z + 6, 4, C.ink, 0)
      if (w.t >= LATE && this.shot.by !== (w.y > this.midY ? 0 : 1)) disc(ctx, w.x, w.y - w.z, REACH, 'rgba(255,214,74,0.12)', 0)
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(40, 46, pl)
      label(ctx, `${this.points[pl]}`, s.x, s.y, 26, { angle: a, fill: PLAYER_COLOR[pl] })
      if (!this.shot && pl === this.server && !this.over) {
        const t = this.sp(this.W / 2, 120, pl)
        label(ctx, 'Tap to serve', t.x, t.y, 20, { angle: a, fill: C.white })
      }
    }
  }
}
