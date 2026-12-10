// Tetherball: a ball on a rope swings round the pole in the middle. Tap the ball when it swings through your half to
// knock it your way: Blue winds it one way, Red the other. Wind the rope all the way round the pole to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const WIN = 4 * 2 * Math.PI, ROPE = 170, WRAP = 4.2, PUSH = 3.6, MAXSPIN = 7, COOL = 0.35, TIME = 60
const DRAG = 0.25

/** One step of the spin: a push of `dir` (+1 Blue, -1 Red, 0 none) and drag. */
export function spin(w, dir, dt) {
  if (dir) w = Math.max(-MAXSPIN, Math.min(MAXSPIN, (Math.sign(w) === dir ? w : 0) + dir * PUSH))
  return w * Math.exp(-DRAG * dt)
}

export class Tetherball extends Scene {
  get hint() { return 'Tap the ball when it swings through your half · Blue winds it one way, Red the other · wind it round to win' }

  build() {
    this.ang = Math.PI / 2
    this.w0 = 1.2 * (Math.random() < 0.5 ? 1 : -1)
    this.wound = 0
    this.cool = [0, 0]
    this.left = TIME
  }

  get rope() { return Math.max(40, Math.min(ROPE, this.W * 0.42) - Math.abs(this.wound) * WRAP) }
  ball() { return { x: this.w / 2 + Math.cos(this.ang) * this.rope, y: this.midY + Math.sin(this.ang) * this.rope } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    disc(ctx, this.w / 2, this.midY, 14, '#8A5230', 4)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.cool[pl]) return
    const b = this.ball(), mine = (b.y > this.midY) === (pl === 0)
    if (!mine || Math.hypot(b.x - x, b.y - y) > 56) return
    this.cool[pl] = this.time + COOL
    this.w0 = spin(this.w0, pl ? -1 : 1, 0)
    sfx('hit')
    buzz(10)
  }

  tick(dt) {
    this.w0 = spin(this.w0, 0, dt)
    this.ang += this.w0 * dt
    this.wound += this.w0 * dt
    if (Math.abs(this.wound) >= WIN && !this.over) {
      sfx('cheer')
      return this.finish(this.wound > 0 ? 0 : 1)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    this.finish(Math.abs(this.wound) < Math.PI ? null : this.wound > 0 ? 0 : 1)
  }

  draw(ctx) {
    const b = this.ball()
    seg(ctx, this.w / 2, this.midY, b.x, b.y, '#FFFDF7', 3)
    disc(ctx, b.x, b.y, 20, C.yellow, 3)
    // How far round each player has wound it.
    for (const pl of PLAYERS) {
      const share = Math.max(0, (pl ? -this.wound : this.wound) / WIN), a = this.angle(pl), p = this.sp(this.W / 2, 40, pl)
      box(ctx, p.x - 80, p.y - 7, 160, 14, 'rgba(36,33,59,0.4)', { r: 7 })
      box(ctx, p.x - 80, p.y - 7, 160 * share, 14, PLAYER_COLOR[pl], { r: 7 })
      const t = this.sp(this.W / 2, 66, pl)
      label(ctx, pl ? 'Wind it ↺' : 'Wind it ↻', t.x, t.y, 15, { angle: a, alpha: 0.8 })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
