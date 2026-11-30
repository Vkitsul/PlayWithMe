// Side-view shootout: each player has a hoop in their half and flicks the ball up into it.
// Gravity pulls each ball towards its owner's edge. Most points in 45 seconds wins.

import { Scene, PLAYERS, Flick, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, disc, box, seg, label } from '../draw.js'

const WALL = 1, BALL = 2
const DURATION = 45, BALL_R = 16, RIM = 30, GRAVITY = 1150, FLOOR = 20

export class Basketball extends Scene {
  get hint() { return `Flick up to shoot · ${DURATION} seconds` }

  build() {
    const { W, H } = this
    this.rimY = H * 0.6
    this.spawn = { x: W * 0.24, y: FLOOR + BALL_R }
    this.timeLeft = DURATION
    this.doubleTime = false
    this.courts = PLAYERS.map(pl => {
      const p = this.sp(this.spawn.x, this.spawn.y, pl)
      const c = {
        pl, rimX: W * 0.62, hoopX: W * 0.62, flick: new Flick(), score: 0, scoreFx: { scale: 1 }, net: 1,
        inFlight: false, scored: false, landed: false, lastY: 0, flightTime: 0, spin: 0, angle: 0, ballScale: 1,
        ball: this.world.body({ ...p, r: BALL_R, m: 0.6, e: 0.55, damping: 0.05, cat: BALL, mask: WALL }),
        tips: [0, 1].map(() => this.world.body({ r: 3.5, m: Infinity, e: 0.5, cat: WALL, mask: BALL })),
        board: this.world.seg(0, 0, 0, 0, WALL),
      }
      this.placeHoop(c)
      this.wall(0, FLOOR, W, FLOOR, pl, WALL)
      this.wall(0, FLOOR, 0, H, pl, WALL)
      this.wall(W, FLOOR, W, H, pl, WALL)
      return c
    })
    this.world.seg(this.field.x, this.midY, this.field.x + W, this.midY, WALL)
  }

  /** Physics for the two rim tips and the board face, at the hoop's current spot. */
  placeHoop(c) {
    Object.assign(c.tips[0], this.sp(c.rimX - RIM, this.rimY, c.pl))
    Object.assign(c.tips[1], this.sp(c.rimX + RIM, this.rimY, c.pl))
    const a = this.sp(c.rimX + RIM + 6, this.rimY - 18, c.pl), b = this.sp(c.rimX + RIM + 6, this.rimY + 86, c.pl)
    Object.assign(c.board, { ax: a.x, ay: a.y, bx: b.x, by: b.y })
  }

  drawStatic(ctx) {
    const { W, H, field: f } = this
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, -f.x, FLOOR, this.w, H - FLOOR, pl === 0 ? '#CFE2FF' : '#FFD8DC')
      for (let i = 1; i < 5; i++) {
        const y = FLOOR + ((H - FLOOR) * i) / 5
        seg(ctx, -f.x, y, this.w, y, 'rgba(255,255,255,0.6)', 3)
      }
      box(ctx, -f.x, -f.y, this.w, f.y + FLOOR, '#E6A764')
      for (let x = 30; x < W; x += 46) seg(ctx, x, -f.y, x, FLOOR - 3, '#C98546', 2)
      seg(ctx, -f.x, FLOOR, this.w, FLOOR, C.ink, 4)
    })
    seg(ctx, 0, this.midY, this.w, this.midY, C.ink, 6)
  }

  draw(ctx) {
    const { W, H } = this
    for (const c of this.courts) {
      const pl = c.pl, angle = this.angle(pl)
      const s = this.sp(W * 0.2, H * 0.72, pl)
      label(ctx, String(c.score), s.x, s.y, 60, { fill: PLAYER_COLOR[pl], angle, scale: c.scoreFx.scale })
      const k = this.sp(W / 2, H - 20, pl)
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), k.x, k.y, 22,
        { fill: this.doubleTime ? C.yellow : C.white, angle })
      this.drawHoop(ctx, c, false)
      const b = c.ball
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(c.angle)
      ctx.scale(c.ballScale, c.ballScale)
      disc(ctx, 0, 0, BALL_R, C.orange, 3, false)
      ctx.beginPath()
      ctx.moveTo(-BALL_R, 0)
      ctx.lineTo(BALL_R, 0)
      ctx.moveTo(0, -BALL_R)
      ctx.lineTo(0, BALL_R)
      for (const side of [-1, 1]) {
        ctx.moveTo(side * BALL_R * 0.55, -BALL_R * 0.83)
        ctx.quadraticCurveTo(side * BALL_R * 0.05, 0, side * BALL_R * 0.55, BALL_R * 0.83)
      }
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
      this.drawHoop(ctx, c, true)
    }
  }

  /** Pole and board go behind the ball, net and rim in front of it. */
  drawHoop(ctx, c, front) {
    const rimY = this.rimY
    this.local(ctx, c.pl, () => {
      ctx.save()
      ctx.translate(c.hoopX, rimY)
      const bx = RIM + 8
      if (!front) {
        box(ctx, bx + 2, FLOOR - rimY, 9, rimY - FLOOR - 10, '#8E95A8', { stroke: C.ink, line: 3 })
        box(ctx, bx - 2, -18, 10, 104, C.white, { stroke: C.ink, line: 3, r: 3 })
        box(ctx, bx - 2, 6, 10, 30, PLAYER_COLOR[c.pl], { stroke: C.ink, line: 2 })
        seg(ctx, RIM, 0, bx, 0, C.ink, 4)
      } else {
        const d = 36 * c.net
        ctx.beginPath()
        for (let i = 0; i <= 4; i++) {
          const t = i / 4
          ctx.moveTo(-RIM + t * RIM * 2, 0)
          ctx.lineTo(-RIM * 0.6 + t * RIM * 1.2, -d)
        }
        ctx.moveTo(-RIM * 0.8, -d / 3)
        ctx.lineTo(RIM * 0.8, -d / 3)
        ctx.moveTo(-RIM * 0.7, (-d * 2) / 3)
        ctx.lineTo(RIM * 0.7, (-d * 2) / 3)
        ctx.strokeStyle = C.white
        ctx.lineWidth = 2.5
        ctx.stroke()
        seg(ctx, -RIM, 0, RIM, 0, C.orange, 6)
      }
      ctx.restore()
    })
  }

  touchDown(id, x, y, pl, t) {
    const c = this.courts[pl]
    c.flick.reset()
    c.flick.add(this.lp(x, y, pl), t)
  }

  touchMove(id, x, y, pl, t) { this.courts[pl].flick.add(this.lp(x, y, pl), t) }

  touchUp(id, x, y, pl, t) {
    const c = this.courts[pl]
    c.flick.add(this.lp(x, y, pl), t)
    const v = c.flick.velocity
    if (c.inFlight || v.y < 250) return
    let sx = v.x * 0.5, sy = v.y * 0.5
    const s = Math.hypot(sx, sy), k = Math.min(1350, Math.max(420, s)) / s
    sx *= k
    sy *= k
    const vel = this.sv(sx, sy, pl)
    Object.assign(c.ball, { vx: vel.x, vy: vel.y })
    c.spin = sx * 0.02 * (pl === 0 ? 1 : -1)
    c.inFlight = true
    c.scored = false
    c.landed = false
    c.flightTime = 0
    c.lastY = this.lp(c.ball.x, c.ball.y, pl).y
    buzz(10)
  }

  tick(dt) {
    this.timeLeft -= dt
    if (!this.doubleTime && this.timeLeft <= 10) {
      this.doubleTime = true
      this.pop('x2 POINTS!', { size: 40, color: C.yellow, hold: 0.8 })
    }
    for (const c of this.courts) {
      if (!c.inFlight) continue
      const b = c.ball
      const g = this.sv(0, -GRAVITY * dt, c.pl)
      b.vx += g.x
      b.vy += g.y
      c.flightTime += dt
      c.angle += c.spin * dt
      const p = this.lp(b.x, b.y, c.pl)
      if (!c.scored && c.lastY > this.rimY && p.y <= this.rimY && Math.abs(p.x - c.rimX) < RIM - 3) this.basket(c)
      c.lastY = p.y
      if (!c.landed && c.flightTime > 0.25 && p.y <= FLOOR + BALL_R + 2) {
        c.landed = true
        this.after(0.5, () => this.respawn(c))
      }
      if (c.flightTime > 6 && !c.landed) {
        c.landed = true
        this.respawn(c)
      }
    }
    if (this.timeLeft <= 0) this.finish(leader(this.courts.map(c => c.score)))
  }

  basket(c) {
    c.scored = true
    const points = this.doubleTime ? 2 : 1
    c.score += points
    this.bump(c.scoreFx)
    this.bump(c, 'net', 1.35)
    const p = this.sp(c.rimX, this.rimY, c.pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[c.pl], C.white, C.yellow])
    const words = ['SWISH!', 'NICE!', 'BUCKET!', `+${points}`]
    this.pop(words[Math.floor(Math.random() * words.length)],
      { players: [c.pl], at: { x: this.W / 2, y: this.H * 0.86 }, size: 34, color: C.yellow, hold: 0.35 })
    buzz(30)
  }

  respawn(c) {
    if (this.over) return
    if (c.scored) {
      // The hoop moves after every basket so no two shots are the same.
      let x = c.rimX
      while (Math.abs(x - c.rimX) < 30) x = this.W * 0.42 + Math.random() * (this.W * 0.58 - RIM - 30)
      c.rimX = x
      this.placeHoop(c)
      this.tween(c, 'hoopX', x, 0.3)
    }
    const p = this.sp(this.spawn.x, this.spawn.y, c.pl)
    Object.assign(c.ball, { x: p.x, y: p.y, vx: 0, vy: 0 })
    c.angle = 0
    c.spin = 0
    c.ballScale = 0.2
    this.tween(c, 'ballScale', 1, 0.18)
    c.inFlight = false
  }
}
