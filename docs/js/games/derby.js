// Derby Race: roll balls up your side into the holes. The near holes move your horse 1, the middle ones 2, the far
// little one 3. Flick gently: a ball that rolls past every hole is wasted. First horse to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const FINISH = 15, BALL = 11
const FRICTION = 2.2, SLOW = 60, CATCH = 260

/** Holes in the player's own coordinates: value, x as a share of the width, y as a share of the half height. */
export const HOLES = [
  { v: 1, x: 0.25, y: 0.42, r: 30 }, { v: 1, x: 0.75, y: 0.42, r: 30 },
  { v: 2, x: 0.35, y: 0.62, r: 24 }, { v: 2, x: 0.65, y: 0.62, r: 24 }, { v: 3, x: 0.5, y: 0.8, r: 19 },
]

/** The hole a slow ball at (x, y) drops into, if any; W and H are the side's size. */
export const holeAt = (x, y, W, H) => HOLES.find(h => Math.hypot(h.x * W - x, h.y * H - y) < h.r - BALL * 0.3) ?? null

export class DerbyRace extends Scene {
  get hint() { return 'Flick a ball up into the holes · near 1, middle 2, far 3 · first horse home wins' }

  build() {
    this.horse = [0, 0]
    this.ball = [null, null]
    this.swipe = new Map()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) {
      const a = this.sp(this.W / 2, this.H * 0.6, pl)
      box(ctx, a.x - this.W / 2 + 14, a.y - this.H * 0.5, this.W - 28, this.H * 0.82, '#2E6B4F', { stroke: C.ink, line: 4, r: 18 })
      for (const h of HOLES) {
        const p = this.sp(h.x * this.W, h.y * this.H, pl)
        disc(ctx, p.x, p.y, h.r, '#1C3B2C', 3)
        label(ctx, String(h.v), p.x, p.y, h.r * 0.8, { angle: this.angle(pl), fill: 'rgba(255,255,255,0.55)', outline: null })
      }
    }
  }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    if (!s || !this.live || this.over || this.ball[s.pl]) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t)
    const vy = (b.y - a.y) / dt, vx = (b.x - a.x) / dt
    if (vy < 80) return
    const k = Math.min(1, 1500 / Math.hypot(vx, vy))
    this.ball[s.pl] = { x: this.W / 2, y: 50, vx: vx * k, vy: vy * k }
    sfx('roll')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const b = this.ball[pl]
      if (!b) continue
      b.x += b.vx * dt
      b.y += b.vy * dt
      const f = Math.exp(-FRICTION * dt)
      b.vx *= f
      b.vy *= f
      if (b.x < 26 || b.x > this.W - 26) b.vx = -b.vx
      const speed = Math.hypot(b.vx, b.vy), hole = speed < CATCH ? holeAt(b.x, b.y, this.W, this.H) : null
      if (hole) {
        this.ball[pl] = null
        this.horse[pl] = Math.min(FINISH, this.horse[pl] + hole.v)
        sfx(hole.v === 3 ? 'big' : 'pop')
        buzz(10)
        if (this.horse[pl] >= FINISH && !this.over) {
          sfx('cheer')
          this.finish(pl)
        }
      } else if (speed < SLOW || b.y > this.H * 0.98) {
        this.ball[pl] = null
        sfx('thud')
      }
    }
  }

  draw(ctx) {
    // The horses race across the middle line.
    for (const pl of PLAYERS) {
      const lane = this.midY + (pl ? -16 : 16), x = 30 + (this.w - 60) * (this.horse[pl] / FINISH)
      box(ctx, 24, lane - 2, this.w - 48, 4, 'rgba(255,255,255,0.4)', { r: 2 })
      label(ctx, '🏇', x, lane, 26, { outline: null })
      circle(ctx, x - 14, lane + 8, 5)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      const b = this.ball[pl]
      if (b) {
        const p = this.sp(b.x, b.y, pl)
        disc(ctx, p.x, p.y, BALL, '#FFFDF7', 3)
      } else if (!this.over) {
        const p = this.sp(this.W / 2, 50, pl)
        disc(ctx, p.x, p.y, BALL, '#FFFDF7', 3)
      }
    }
    label(ctx, '🏁', this.w - 20, this.midY, 22, { outline: null })
  }
}
