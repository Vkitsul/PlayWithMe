// Beach Ball Blitz: a big beach ball rolls between you. Tap and your water cannon fires a splash towards your finger; hit
// the ball to push it at them, hit it off centre to send it sideways. The longer a round lasts, the harder every splash
// hits. Get it over their line. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg, shine } from '../draw.js'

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
    this.wet = []
    this.served = this.time
    this.b = { x: this.w / 2 + (Math.random() - 0.5) * 100, y: this.midY, a: 0, spin: 0, big: 0, bigV: 0, vx: (Math.random() < 0.5 ? -1 : 1) * 60, vy: 0 }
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
      // Hit off centre it also starts to spin, and it gives like rubber.
      const nx = (b.x - s.x) / BALL, ny = (b.y - s.y) / BALL
      b.spin += (nx * s.vy - ny * s.vx) * -0.006
      b.bigV -= 3.2
      for (let i = 0; i < 9; i++) this.wet.push({ x: s.x, y: s.y, vx: -nx * 90 + (Math.random() - 0.5) * 260, vy: -ny * 90 + (Math.random() - 0.5) * 260, at: this.time, r: 3 + Math.random() * 4 })
      Object.assign(b, hit(b, s.x, s.y, PUSH * (1 + GROW * (this.time - this.served))))
      s.gone = true
      sfx('splash')
    }
    this.shots = this.shots.filter(s => !s.gone && s.x > 0 && s.x < this.w && s.y > 0 && s.y < this.h)
    this.wet = this.wet.filter(d => this.time - d.at < 0.5)
    for (const d of this.wet) (d.x += d.vx * dt), (d.y += d.vy * dt)
    // A spinning ball curves through the water, and the spin wears off.
    b.a += b.spin * dt
    b.spin *= Math.exp(-0.7 * dt)
    b.vx -= b.vy * b.spin * 0.09 * dt
    b.vy += b.vx * b.spin * 0.09 * dt
    b.bigV += (-b.big * 320 - b.bigV * 9) * dt
    b.big += b.bigV * dt
    b.vx *= 1 - DRAG * dt
    b.vy *= 1 - DRAG * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    const x0 = f.x + BALL, x1 = f.x + f.w - BALL
    if (b.x < x0 || b.x > x1) (b.x = Math.max(x0, Math.min(x1, b.x))), (b.vx *= -0.8), (b.spin += b.vy * 0.012 * Math.sign(b.vx)), (b.bigV -= 2)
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
    for (const s of this.shots) for (let k = 4; k >= 0; k--) disc(ctx, s.x - s.vx * k * 0.013, s.y - s.vy * k * 0.013, SHOT * (1 - k * 0.16), k ? '#A9E4FF' : '#E3F7FF', k ? 0 : 2.5, false)
    const b = this.b, R = BALL * (1 + b.big)
    // Rings on the water around the floating ball.
    for (const k of [0, 0.5]) {
      const q = (this.time * 0.6 + k) % 1
      circle(ctx, b.x, b.y, BALL + 4 + q * 26)
      ctx.lineWidth = 3
      ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - q)})`
      ctx.stroke()
    }
    disc(ctx, b.x + 5, b.y + 9, R, 'rgba(10,60,100,0.28)', 0, false)
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(b.a)
    circle(ctx, 0, 0, R)
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.save()
    ctx.clip()
    // Curved panels that meet at a button off the middle, as if seen at a slant.
    ;['#FF5A6B', '#FFC93D', '#4FB4FF'].forEach((c, i) => {
      const a = (i * Math.PI * 2) / 3
      ctx.beginPath()
      ctx.moveTo(-7, -7)
      ctx.quadraticCurveTo(Math.cos(a - 0.25) * R * 0.7, Math.sin(a - 0.25) * R * 0.7, Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2)
      ctx.lineTo(Math.cos(a + Math.PI / 3) * R * 1.2, Math.sin(a + Math.PI / 3) * R * 1.2)
      ctx.quadraticCurveTo(Math.cos(a + Math.PI / 3 - 0.25) * R * 0.7, Math.sin(a + Math.PI / 3 - 0.25) * R * 0.7, -7, -7)
      ctx.fillStyle = c
      ctx.fill()
    })
    ctx.restore()
    disc(ctx, -7, -7, 6, C.white, 2, false)
    ctx.restore()
    ctx.globalAlpha = 0.9
    disc(ctx, b.x, b.y, R, 'rgba(255,255,255,0.02)', 4, false)
    ctx.globalAlpha = 1
    shine(ctx, b.x, b.y, R)
    for (const d of this.wet) disc(ctx, d.x, d.y, d.r * (1 - (this.time - d.at) / 0.5), '#E3F7FF', 0, false)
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
