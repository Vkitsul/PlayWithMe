// Juggle Off: balls fall toward your edge; tap a ball to bump it back up. A new ball joins every few seconds.
// Each ball that reaches your edge costs a heart. Last one juggling wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const HEARTS = 3, R = 24, MAXBALLS = 4, EVERY = 7
const G = 620, FLOOR = 30

/** The bump: straight up with a little sideways push away from where the finger hit. */
export const bump = (ball, tx) => ({ ...ball, vy: 560 + Math.random() * 80, vx: (ball.x - tx) * 6 + (Math.random() - 0.5) * 60 })

export class JuggleOff extends Scene {
  get hint() { return 'Tap a ball to bump it up · each ball that lands costs a heart · last one juggling wins' }

  build() {
    this.balls = PLAYERS.map(() => [])
    this.hearts = [HEARTS, HEARTS]
    this.added = 0
  }

  begin() {
    for (const pl of PLAYERS) this.add(pl)
    this.added = this.time
  }

  add(pl) {
    this.balls[pl].push({ x: this.W / 2 + (Math.random() - 0.5) * 120, y: this.H - 60, vx: (Math.random() - 0.5) * 80, vy: 0, c: ['#FF7FA8', '#FFC93D', '#6CCB5F', '#B98CFF'][this.balls[pl].length % 4] })
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), b = this.balls[pl].find(q => Math.hypot(q.x - l.x, q.y - l.y) < R + 18)
    if (!b) return
    Object.assign(b, bump(b, l.x))
    sfx('tap')
    buzz(5)
  }

  tick(dt) {
    if (this.time - this.added > EVERY && this.balls[0].length < MAXBALLS) {
      this.added = this.time
      for (const pl of PLAYERS) if (this.hearts[pl]) this.add(pl)
    }
    for (const pl of PLAYERS) for (const b of this.balls[pl]) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vy -= G * dt
      if (b.x < R) (b.x = R), (b.vx = Math.abs(b.vx))
      if (b.x > this.W - R) (b.x = this.W - R), (b.vx = -Math.abs(b.vx))
      if (b.y > this.H - R) (b.y = this.H - R), (b.vy = -Math.abs(b.vy) * 0.5)
      if (b.y > FLOOR || this.over) continue
      // Dropped: lose a heart and the ball comes back from the top of your side.
      this.hearts[pl]--
      sfx('splat')
      buzz(30)
      const p = this.sp(b.x, FLOOR, pl)
      this.puff(p.x, p.y, b.c, 12, 6)
      Object.assign(b, { y: this.H - 60, vy: 0, vx: (Math.random() - 0.5) * 80 })
      if (!this.hearts[pl]) {
        this.finish(1 - pl)
        return
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      for (const b of this.balls[pl]) {
        const p = this.sp(b.x, b.y, pl)
        disc(ctx, p.x, p.y, R, b.c, 3)
        disc(ctx, p.x - R * 0.3 * (pl ? -1 : 1), p.y - R * 0.3 * (pl ? -1 : 1), R * 0.25, 'rgba(255,255,255,0.6)', 0)
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, '❤'.repeat(this.hearts[pl]) + '♡'.repeat(HEARTS - this.hearts[pl]), t.x, t.y, 20, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}
