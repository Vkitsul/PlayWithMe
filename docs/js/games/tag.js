// Tag: one blob is "it" and chases the other round the bushes. Touch it to pass it on; the new "it" waits a moment
// before giving chase. Whoever spent less time being "it" when the clock runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label } from '../draw.js'

const ROUND = 60, R = 24, CHASE = 265, RUN = 235, WAIT = 1.2, STICK = 46

export class Tag extends Scene {
  get hint() { return 'Drag anywhere on your side to run · touch to pass on "it"' }

  build() {
    this.blobs = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, 80, pl), vx: 0, vy: 0 }))
    // Bushes come in mirrored pairs so neither end is easier.
    this.bushes = PLAYERS.flatMap(pl => [{ ...this.sp(this.W * 0.27, this.H * 0.58, pl), r: 32 }, { ...this.sp(this.W * 0.76, this.H * 0.22, pl), r: 26 }])
    this.it = Math.random() < 0.5 ? 0 : 1
    this.itTime = [0, 0]
    this.wait = 0
    this.sticks = [null, null]
    this.left = ROUND
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const b of this.bushes) {
      disc(ctx, b.x, b.y, b.r, '#3E9A4A', 4)
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26 + b.x
        disc(ctx, b.x + Math.cos(a) * b.r * 0.5, b.y + Math.sin(a) * b.r * 0.5, b.r * 0.42, '#54B45C', 0, false)
      }
      disc(ctx, b.x - b.r * 0.2, b.y - b.r * 0.25, b.r * 0.12, '#FF7FA8', 2, false)
    }
  }

  begin() { this.wait = WAIT }

  touchDown(id, x, y, pl) {
    if (!this.sticks[pl]) this.sticks[pl] = { id, x, y, dx: 0, dy: 0 }
  }

  touchMove(id, x, y, pl) {
    const s = this.sticks[pl]
    if (s?.id !== id) return
    s.dx = x - s.x
    s.dy = y - s.y
    // The anchor trails a finger that goes past the rim, so turning back is instant.
    const d = Math.hypot(s.dx, s.dy)
    if (d > STICK) {
      s.x = x - (s.dx / d) * STICK
      s.y = y - (s.dy / d) * STICK
      s.dx = x - s.x
      s.dy = y - s.y
    }
  }

  touchUp(id, x, y, pl) {
    if (this.sticks[pl]?.id === id) this.sticks[pl] = null
  }

  tick(dt) {
    this.left -= dt
    this.itTime[this.it] += dt
    this.wait -= dt
    const f = this.field
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], s = this.sticks[pl], top = pl === this.it ? CHASE : RUN
      let tx = 0, ty = 0
      if (s && !(pl === this.it && this.wait > 0)) {
        const d = Math.hypot(s.dx, s.dy)
        if (d > 6) {
          const k = Math.min(1, d / STICK) * top
          tx = (s.dx / d) * k
          ty = (s.dy / d) * k
        }
      }
      const e = 1 - Math.exp(-12 * dt)
      b.vx += (tx - b.vx) * e
      b.vy += (ty - b.vy) * e
      b.x = Math.max(f.x + R, Math.min(f.x + f.w - R, b.x + b.vx * dt))
      b.y = Math.max(f.y + R, Math.min(f.y + f.h - R, b.y + b.vy * dt))
      for (const o of this.bushes) {
        const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1
        if (d < o.r + R) {
          b.x = o.x + (dx / d) * (o.r + R)
          b.y = o.y + (dy / d) * (o.r + R)
        }
      }
    }
    const [a, b] = this.blobs
    if (this.wait <= 0 && Math.hypot(a.x - b.x, a.y - b.y) < R * 2) {
      const tagger = this.it
      this.it = 1 - tagger
      this.wait = WAIT
      const runner = this.blobs[this.it]
      this.confetti((a.x + b.x) / 2, (a.y + b.y) / 2, [PLAYER_COLOR[tagger], C.yellow, C.white], 16)
      this.pop('Tagged you!', { players: [tagger], at: { x: this.W / 2, y: this.H * 0.45 }, size: 30, color: C.yellow, hold: 0.3 })
      this.pop("You're it!", { players: [this.it], at: { x: this.W / 2, y: this.H * 0.45 }, size: 30, color: C.red, hold: 0.3 })
      runner.vx *= 0.2
      runner.vy *= 0.2
      sfx('hit')
      buzz(30)
    }
    if (this.left <= 0) {
      const d = this.itTime[0] - this.itTime[1]
      this.finish(Math.abs(d) < 0.05 ? null : d < 0 ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const s = this.sticks[pl]
      if (!s) continue
      circle(ctx, s.x, s.y, STICK)
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.stroke()
      disc(ctx, s.x + s.dx, s.y + s.dy, 16, 'rgba(255,255,255,0.7)', 2, false)
    }
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], it = pl === this.it, held = it && this.wait > 0 && this.live
      if (it) {
        circle(ctx, b.x, b.y, R + 7 + Math.sin(t * 8) * 2)
        ctx.lineWidth = 5
        ctx.strokeStyle = held ? 'rgba(255,90,107,0.45)' : '#FF5A6B'
        ctx.stroke()
      }
      blob(ctx, b.x, b.y, R, PLAYER_COLOR[pl], { angle: this.angle(pl), look: this.blobs[1 - pl], blink: t % 3.3 > 3.2, mood: held ? 'sad' : 'happy' })
      if (it) label(ctx, 'IT', b.x, b.y - (pl ? -1 : 1) * (R + 16), 18, { fill: C.yellow, angle: this.angle(pl) })
    }
    // Status along each player's own edge, out of the way of the chase.
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 26, pl), it = pl === this.it
      label(ctx, `${it ? (this.wait > 0 ? 'Wait…' : 'Chase!') : 'Run!'}  ·  it ${this.itTime[pl].toFixed(1)} s`, p.x, p.y, 18, { fill: it ? '#FF5A6B' : C.white, angle: this.angle(pl) })
    }
    this.drawClock(ctx, Math.max(0, this.left), ROUND, this.W - 30, 30, 16)
  }
}
