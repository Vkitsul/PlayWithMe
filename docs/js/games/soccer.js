// Air-hockey style soccer: drag your blob around your half and knock the ball into the far goal.

import { Scene, BLUE, RED, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, disc, box, seg, label, blob, blinking, circle } from '../draw.js'
import { clampSpeed } from '../physics.js'

const WALL = 1, BALL = 2, STRIKER = 4, FENCE = 8
const GOALS = 5, BALL_R = 14, STRIKER_R = 30
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class Soccer extends Scene {
  get hint() { return `Drag your blob · first to ${GOALS} goals` }

  build() {
    const { W, H } = this
    this.goalHalf = W * 0.19
    // The net sits in the margin outside the field, but must be deep enough to swallow the ball.
    this.goalDepth = Math.max(Math.min(this.field.y - 10, 44), BALL_R * 2 + 6)
    const c = this.sp(W / 2, H, BLUE)
    this.ball = this.world.body({ x: c.x, y: c.y, r: BALL_R, m: 0.4, e: 0.88, damping: 0.45, cat: BALL, mask: WALL | STRIKER })
    this.strikers = PLAYERS.map(pl => {
      const p = this.sp(W / 2, H * 0.35, pl)
      return this.world.body({ ...p, r: STRIKER_R, m: 4, e: 0.2, damping: 8, cat: STRIKER, mask: WALL | BALL | FENCE })
    })
    this.score = [0, 0]
    this.scoreFx = [{ scale: 1 }, { scale: 1 }]
    this.drivers = [null, null]
    this.ballLocked = true
    this.ballScale = 1

    const gl = W / 2 - this.goalHalf, gr = W / 2 + this.goalHalf, d = this.goalDepth
    for (const pl of PLAYERS) {
      // Own side wall, own end with the goal box, other side wall.
      const pts = [[0, H], [0, 0], [gl, 0], [gl, -d], [gr, -d], [gr, 0], [W, 0], [W, H]]
      for (let i = 0; i < pts.length - 1; i++) this.wall(...pts[i], ...pts[i + 1], pl, WALL)
      // Strikers may not enter their own goal.
      this.wall(gl, 0, gr, 0, pl, FENCE)
    }
    this.world.seg(this.field.x, this.midY, this.field.x + W, this.midY, FENCE)
  }

  begin() { this.ballLocked = false }

  drawStatic(ctx) {
    const { W, H, field: f } = this
    const stripes = 12, sh = this.h / stripes
    ctx.fillStyle = '#2E9A57'
    ctx.fillRect(0, 0, this.w, this.h)
    ctx.fillStyle = '#36A862'
    for (let i = 0; i < stripes; i += 2) ctx.fillRect(0, i * sh, this.w, sh)
    const chalk = 'rgba(255,255,255,0.85)'
    box(ctx, f.x, f.y, f.w, f.h, null, { stroke: chalk, line: 4, r: 22 })
    seg(ctx, f.x, this.midY, f.x + f.w, this.midY, chalk, 4)
    circle(ctx, f.x + f.w / 2, this.midY, 58)
    ctx.strokeStyle = chalk
    ctx.lineWidth = 4
    ctx.stroke()
    const gh = this.goalHalf, d = this.goalDepth
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, W * 0.2, 0, W * 0.6, H * 0.26, null, { stroke: chalk, line: 4, r: 10 })
      box(ctx, W / 2 - gh, -d, gh * 2, d, 'rgba(255,255,255,0.25)', { stroke: C.white, line: 3, r: 6 })
      for (let x = W / 2 - gh + 10; x < W / 2 + gh; x += 10) seg(ctx, x, -d, x, 0, 'rgba(255,255,255,0.5)', 1.5)
      for (const side of [-1, 1]) disc(ctx, W / 2 + side * gh, 0, 6, PLAYER_COLOR[pl], 2.5, false)
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const p = this.sp(this.W - 34, this.H - 44, pl)
      label(ctx, String(this.score[pl]), p.x, p.y, 56,
        { fill: 'rgba(255,255,255,0.9)', angle: this.angle(pl), scale: this.scoreFx[pl].scale })
    }
    const b = this.ball
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.scale(this.ballScale, this.ballScale)
    disc(ctx, 0, 0, BALL_R, C.white, 3)
    ctx.fillStyle = C.ink
    circle(ctx, 0, 0, BALL_R * 0.38)
    ctx.fill()
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2
      circle(ctx, Math.cos(a) * BALL_R * 0.78, Math.sin(a) * BALL_R * 0.78, BALL_R * 0.16)
      ctx.fill()
    }
    ctx.restore()
    for (const pl of PLAYERS) {
      const s = this.strikers[pl]
      blob(ctx, s.x, s.y, STRIKER_R, PLAYER_COLOR[pl], { angle: this.angle(pl), look: b, blink: blinking(this.time, pl * 1.3) })
    }
  }

  touchDown(id, x, y, pl) { this.drivers[pl] = { id, target: this.target(x, y, pl) } }

  touchMove(id, x, y, pl) {
    if (this.drivers[pl]?.id === id) this.drivers[pl].target = this.target(x, y, pl)
  }

  touchUp(id, x, y, pl) {
    if (this.drivers[pl]?.id === id) this.drivers[pl] = null
  }

  /** Finger position clamped to the player's own half. */
  target(x, y, pl) {
    const l = this.lp(x, y, pl)
    return this.sp(clamp(l.x, STRIKER_R, this.W - STRIKER_R), clamp(l.y, STRIKER_R, this.H - STRIKER_R), pl)
  }

  tick() {
    for (const pl of PLAYERS) {
      const s = this.strikers[pl], d = this.drivers[pl]
      if (!d) continue
      s.vx = (d.target.x - s.x) * 18
      s.vy = (d.target.y - s.y) * 18
      clampSpeed(s, 1800)
    }
    clampSpeed(this.ball, 1500)
    if (this.ballLocked) return
    const ly = this.lp(this.ball.x, this.ball.y, BLUE).y
    if (ly < -BALL_R - 1) this.goal(RED)
    else if (ly > 2 * this.H + BALL_R + 1) this.goal(BLUE)
  }

  goal(pl) {
    const b = this.ball
    this.ballLocked = true
    this.score[pl]++
    this.bump(this.scoreFx[pl], 'scale', 1.5)
    buzz(40)
    this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
    this.pop('GOAL!', { players: [pl], size: 60, color: C.yellow })
    this.pop('Oops!', { players: [other(pl)], size: 40 })
    if (this.score[pl] >= GOALS) return this.finish(pl)
    this.after(1.2, () => {
      const c = this.sp(this.W / 2, this.H, BLUE)
      Object.assign(b, { x: c.x, y: c.y, vx: 0, vy: 0 })
      this.ballScale = 0.1
      this.tween(this, 'ballScale', 1, 0.25)
      this.ballLocked = false
    })
  }
}
