// Juggle Off: balls fall toward your edge; tap a ball to bump it back up. A new ball joins every few seconds.
// Each ball that reaches your edge costs a heart. Last one juggling wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 60, pl, () => {
      box(ctx, -this.W / 2 + 6, 0, this.W - 12, 12, '#E9B872', { stroke: C.ink, line: 3.5, r: 5 })
      for (let x = -this.W / 2 + 44; x < this.W / 2 - 20; x += 42) seg(ctx, x, 2, x, 10, 'rgba(36,33,59,0.3)', 2)
    })
  }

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
      // The juggler runs under the lowest ball and looks up at it.
      const low = this.balls[pl].reduce((a, b) => (!a || b.y < a.y ? b : a), null), me = this.jugglers?.[pl] ?? this.W / 2
      this.jugglers ??= [this.W / 2, this.W / 2]
      this.jugglers[pl] = me + ((low?.x ?? this.W / 2) - me) * 0.12
      for (const b of this.balls[pl]) {
        const near = Math.max(0, 1 - b.y / this.H)
        this.facing(ctx, b.x, 62, pl, () => {
          ctx.fillStyle = `rgba(16,12,40,${0.15 + near * 0.3})`
          ctx.beginPath()
          ctx.ellipse(0, 0, 10 + near * 14, 3 + near * 3, 0, 0, Math.PI * 2)
          ctx.fill()
        })
      }
      this.facing(ctx, me, 82, pl, () => runner(ctx, 0, 0, 19, PLAYER_COLOR[pl], { stride: me * 0.12, look: low ? { x: low.x - me, y: 82 - low.y } : null, mood: low && low.y < 150 ? 'wow' : 'happy' }))
      for (const b of this.balls[pl]) this.facing(ctx, b.x, b.y, pl, () => {
        // A beach ball that turns as it drifts.
        disc(ctx, 0, 0, R, C.white, 3)
        ctx.save()
        ctx.rotate(b.x * 0.03)
        ctx.fillStyle = b.c
        for (let k = 0; k < 3; k++) {
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, R - 1.5, (k * Math.PI * 2) / 3, (k * Math.PI * 2) / 3 + Math.PI / 3)
          ctx.closePath()
          ctx.fill()
        }
        disc(ctx, 0, 0, 5, C.white, 2, false)
        ctx.restore()
        circle(ctx, -R * 0.35, -R * 0.4, R * 0.2)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
      })
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, '❤'.repeat(this.hearts[pl]) + '♡'.repeat(HEARTS - this.hearts[pl]), t.x, t.y, 20, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
  }
}
