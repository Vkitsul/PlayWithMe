// Ping Pong: slide your paddle along your edge and send the ball past the other one. First to 7.
// Where the ball meets the paddle sets its angle, and every hit makes it a little faster.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, label } from '../draw.js'
import { View3D, ball, block } from '../three-kit.js'

const WIN = 7, PAD_W = 92, PAD_H = 14, PAD_Y = 46, BALL_R = 8, SERVE = 380, MAX = 1100

export class PingPong extends Scene {
  get hint() { return `Slide your paddle · first to ${WIN}` }
  get crowd() { return [[44, this.W]] }

  build() {
    this.paddles = PLAYERS.map(() => ({ x: this.W / 2, id: null, squash: 1 }))
    this.score = [0, 0]
    this.ball = { ...this.sp(this.W / 2, this.H, 0), vx: 0, vy: 0, live: false }
  }

  begin() { this.serve(Math.random() < 0.5 ? 0 : 1) }

  /** The ball starts in the middle and heads for `pl`. */
  serve(pl) {
    const b = this.ball, a = (Math.random() - 0.5) * 0.9
    Object.assign(b, this.sp(this.W / 2, this.H, 0))
    const v = this.sv(Math.sin(a) * SERVE, -Math.cos(a) * SERVE, pl)
    b.vx = v.x
    b.vy = v.y
    b.live = true
  }

  drawStatic(ctx) {
    const f = this.field
    // A gym floor around the table.
    ctx.fillStyle = '#E9A35B'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let x = 0, i = 0; x < this.w; x += 30, i++) box(ctx, x, 0, 28, this.h, i % 2 ? '#E39A50' : '#EEAD68')
    for (let i = 0; i < 40; i++) box(ctx, Math.floor((i * 7.3) % 14) * 30, (i * 131) % this.h, 28, 3, 'rgba(120,60,20,0.22)')
    box(ctx, f.x - 5, f.y - 2, f.w + 10, f.h + 10, 'rgba(36,33,59,0.3)', { r: 10 })
    box(ctx, f.x - 5, f.y - 5, f.w + 10, f.h + 10, C.ink, { r: 10 })
    box(ctx, f.x, f.y, f.w, f.h, '#2F7FC0', { stroke: C.white, line: 4, r: 6 })
    seg(ctx, f.x + f.w / 2, f.y, f.x + f.w / 2, f.y + f.h, 'rgba(255,255,255,0.6)', 2)
    // The net across the middle.
    box(ctx, f.x - 6, this.midY - 4, f.w + 12, 8, C.white, { stroke: C.ink, line: 2.5, r: 3 })
    for (let x = f.x + 6; x < f.x + f.w; x += 12) seg(ctx, x, this.midY - 3, x, this.midY + 3, 'rgba(36,33,59,0.35)', 1.5)
  }

  build3D() {
    const v = new View3D(this)
    v.add(v.at(block('#FFFFFF', this.W + 12, 16, 6), { x: this.field.x + this.W / 2, y: this.midY }))
    this.paddles3 = PLAYERS.map(pl => v.add(block(PLAYER_COLOR[pl], PAD_W, 14, PAD_H)))
    this.ball3 = v.add(ball('#FFF6E0', BALL_R))
    this.trail3 = v.trail('#FFE27A', BALL_R)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.ball
    PLAYERS.forEach(pl => {
      const p = this.paddles[pl], m = this.paddles3[pl]
      v.at(m, this.sp(p.x, PAD_Y, pl))
      m.scale.set(2 - p.squash, 1, p.squash)
    })
    // The ball hops a little as it crosses the table.
    v.at(this.ball3, b, Math.abs(Math.sin((b.y - this.midY) / 70)) * 14)
    this.trail3(b, Math.abs(Math.sin((b.y - this.midY) / 70)) * 14)
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const s = this.sp(this.W - 36, this.H - 50, pl)
      label(ctx, String(this.score[pl]), s.x, s.y, 52, { fill: 'rgba(255,255,255,0.85)', angle: this.angle(pl) })
    }
  }

  touchDown(id, x, y, pl) {
    this.paddles[pl].id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const p = this.paddles[pl]
    if (p.id !== id) return
    p.x = Math.max(PAD_W / 2, Math.min(this.W - PAD_W / 2, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) {
    if (this.paddles[pl].id === id) this.paddles[pl].id = null
  }

  tick(dt) {
    const b = this.ball
    if (!b.live) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    const left = this.field.x + BALL_R, right = this.field.x + this.W - BALL_R
    if (b.x < left || b.x > right) {
      b.x = Math.max(left, Math.min(right, b.x))
      b.vx = -b.vx
    }
    for (const pl of PLAYERS) {
      const l = this.lp(b.x, b.y, pl), v = this.sv(b.vx, b.vy, pl), p = this.paddles[pl]
      const face = PAD_Y + PAD_H / 2
      if (v.y < 0 && l.y - BALL_R <= face && l.y >= PAD_Y - PAD_H && Math.abs(l.x - p.x) <= PAD_W / 2 + BALL_R) {
        // The farther from the paddle's middle, the sharper the angle.
        const off = Math.max(-1, Math.min(1, (l.x - p.x) / (PAD_W / 2)))
        const speed = Math.min(Math.hypot(b.vx, b.vy) * 1.06, MAX), a = off * 1.0
        const nv = this.sv(Math.sin(a) * speed, Math.cos(a) * speed, pl)
        b.vx = nv.x
        b.vy = nv.y
        Object.assign(b, this.sp(l.x, face + BALL_R, pl), { vx: b.vx, vy: b.vy })
        p.squash = 0.6
        this.tween(p, 'squash', 1, 0.2)
        this.spark(b.x, b.y, 0.4 + 0.6 * (speed / MAX))
        buzz(12)
      }
      if (l.y < -BALL_R * 2) this.point(other(pl))
    }
  }

  point(pl) {
    const b = this.ball
    b.live = false
    this.score[pl]++
    this.pop('Point!', { players: [pl], size: 40, color: C.yellow, hold: 0.4 })
    buzz(30)
    if (this.score[pl] >= WIN) return this.finish(pl)
    this.after(1, () => this.serve(other(pl)))
  }
}
