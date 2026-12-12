// Beach Ball Blitz: a big beach ball rolls between you. Tap and your water cannon fires a splash towards your finger; hit
// the ball to push it at them, hit it off centre to send it sideways. The longer a round lasts, the harder every splash
// hits. Get it over their line. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const GOAL = 3, BALL = 36, SHOT = 9, FAST = 620, REST = 0.2, PUSH = 42, GROW = 0.12, DRAG = 0.45, LINE = 84, GUN = 40

/** The ball's new speed after a splash at (x, y): straight away from where it was hit. */
export function hit(b, x, y, push) {
  const d = Math.hypot(b.x - x, b.y - y) || 1
  return { vx: b.vx + ((b.x - x) / d) * push, vy: b.vy + ((b.y - y) / d) * push }
}

export class BeachBallBlitz extends Scene {
  get hint() { return 'Tap to fire at the beach ball · push it over their line · first to three' }

  build() {
    this.score = [0, 0]
    this.rest = [0, 0]
    this.aim = [Math.PI / 2, Math.PI / 2]
    this.serve()
  }

  serve() {
    this.shots = []
    this.served = this.time
    this.b = { x: this.w / 2 + (Math.random() - 0.5) * 100, y: this.midY, vx: (Math.random() < 0.5 ? -1 : 1) * 60, vy: 0 }
  }

  begin() { this.served = this.time }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    for (const pl of PLAYERS) {
      const a = this.sp(0, LINE, pl), b = this.sp(this.W, LINE, pl)
      seg(ctx, a.x, a.y, b.x, b.y, C.white, 9)
      seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 5)
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.hold || this.time < this.rest[pl]) return
    const l = this.lp(x, y, pl), a = Math.max(0.25, Math.min(Math.PI - 0.25, Math.atan2(l.y - GUN, l.x - this.W / 2)))
    const at = this.sp(this.W / 2 + Math.cos(a) * 34, GUN + Math.sin(a) * 34, pl), v = this.sv(Math.cos(a) * FAST, Math.sin(a) * FAST, pl)
    this.aim[pl] = a
    this.rest[pl] = this.time + REST
    this.shots.push({ ...at, vx: v.x, vy: v.y, pl })
    sfx('shoot')
  }

  tick(dt) {
    const b = this.b, f = this.field
    if (this.hold) return
    // Splashes move less than their own width each small step, so none jumps over the ball.
    for (let k = 0; k < 2; k++) for (const s of this.shots) {
      s.x += (s.vx * dt) / 2
      s.y += (s.vy * dt) / 2
      if (s.gone || Math.hypot(s.x - b.x, s.y - b.y) > BALL + SHOT) continue
      Object.assign(b, hit(b, s.x, s.y, PUSH * (1 + GROW * (this.time - this.served))))
      s.gone = true
      this.puff(s.x, s.y, '#BFEBFF', 5, 6)
      sfx('splash')
    }
    this.shots = this.shots.filter(s => !s.gone && s.x > 0 && s.x < this.w && s.y > 0 && s.y < this.h)
    b.vx *= 1 - DRAG * dt
    b.vy *= 1 - DRAG * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    const x0 = f.x + BALL, x1 = f.x + f.w - BALL
    if (b.x < x0 || b.x > x1) (b.x = Math.max(x0, Math.min(x1, b.x))), (b.vx *= -0.8)
    if (Math.abs(b.y - this.midY) < this.H - LINE) return
    const pl = b.y > this.midY ? 1 : 0
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    buzz(25)
    this.pop('Over the line!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.5 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.2, () => {
      this.hold = false
      this.serve()
    })
  }

  draw(ctx) {
    for (const s of this.shots) disc(ctx, s.x, s.y, SHOT, '#7ED0F5', 3, false)
    const b = this.b, turn = b.x * 0.02
    disc(ctx, b.x, b.y, BALL, C.white, 4)
    ;['#FF5A6B', '#FFC93D', '#4FB4FF'].forEach((c, i) => {
      const a = turn + (i * Math.PI * 2) / 3
      ctx.beginPath()
      ctx.moveTo(b.x, b.y)
      ctx.arc(b.x, b.y, BALL - 3, a, a + Math.PI / 3)
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
    })
    circle(ctx, b.x, b.y, 7)
    ctx.fillStyle = C.white
    ctx.fill()
    for (const pl of PLAYERS) {
      const a = this.aim[pl], g = this.sp(this.W / 2, GUN, pl), e = this.sp(this.W / 2 + Math.cos(a) * 34, GUN + Math.sin(a) * 34, pl)
      seg(ctx, g.x, g.y, e.x, e.y, C.ink, 20)
      seg(ctx, g.x, g.y, e.x, e.y, '#C9D2DE', 13)
      disc(ctx, g.x, g.y, 20, PLAYER_COLOR[pl], 4)
      const t = this.sp(this.W / 2 + 100, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
