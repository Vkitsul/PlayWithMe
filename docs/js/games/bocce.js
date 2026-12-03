// Bocce (rules in rules/bocce.js): get closer to the white jack than the other side. Whoever is farther throws next.
// Three balls each, first to 4 points.

import { Scene, PLAYERS, Flick, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { View3D, ball, rolling, spots } from '../three-kit.js'
import { speed } from '../physics.js'
import * as rules from '../rules/bocce.js'

const { BALLS, WIN } = rules
const R = 19, JACK = 10, LINE = 100, START_Y = 56, MAX = 640, FENCE = 4, LIGHT = ['#8FBBFF', '#FF9AA5']

export class Bocce extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick your ball close to the white jack' }

  build() {
    const f = this.field
    this.score = [0, 0]
    this.starter = Math.random() < 0.5 ? 0 : 1
    this.round = 0
    this.lean = Math.random() < 0.5 ? 1 : -1
    this.jack = this.world.body({ r: JACK, m: 0.35, e: 0.6, damping: 1.5 })
    this.balls = PLAYERS.flatMap(pl => Array.from({ length: BALLS }, () => Object.assign(this.world.body({ r: R, m: 1, e: 0.6, damping: 1.2, on: false, mask: 0xffff & ~FENCE }), { pl, played: false })))
    const a = 9
    this.world.seg(f.x + a, f.y + a, f.x + f.w - a, f.y + a)
    this.world.seg(f.x + a, f.y + f.h - a, f.x + f.w - a, f.y + f.h - a)
    this.world.seg(f.x + a, f.y + a, f.x + a, f.y + f.h - a)
    this.world.seg(f.x + f.w - a, f.y + a, f.x + f.w - a, f.y + f.h - a)
    // Only the jack feels these: it never ends up behind a throwing line.
    for (const pl of PLAYERS) this.wall(0, LINE + 34, this.W, LINE + 34, pl, FENCE)
    this.startRound()
  }

  startRound() {
    for (const b of this.balls) Object.assign(b, { on: false, played: false, vx: 0, vy: 0 })
    // The jack is never nearer to the same side twice in a row.
    this.lean = -this.lean
    Object.assign(this.jack, { x: this.w / 2 + (Math.random() - 0.5) * this.W * 0.55, y: this.midY + this.lean * Math.random() * this.H * 0.16, vx: 0, vy: 0 })
    this.turn = (this.starter + this.round) % 2
    this.next()
  }

  next() {
    this.ball = this.balls.find(b => b.pl === this.turn && !b.played)
    Object.assign(this.ball, this.sp(this.W / 2, START_Y, this.turn), { on: true, vx: 0, vy: 0 })
    this.phase = 'aim'
    this.grab = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const f = this.field
    box(ctx, f.x, f.y, f.w, f.h, '#F0D5A0', { stroke: C.ink, line: 5, r: 18 })
    // Sand, raked in wide waves.
    for (let i = 0; i < 170; i++) {
      circle(ctx, f.x + 14 + ((i * 97) % (f.w - 28)), f.y + 14 + ((i * 211) % (f.h - 28)), 1.2 + (i % 3) * 0.7)
      ctx.fillStyle = i % 2 ? 'rgba(160,110,50,0.2)' : 'rgba(255,255,255,0.3)'
      ctx.fill()
    }
    for (let k = 0; k < 9; k++) {
      ctx.beginPath()
      for (let x = 0; x <= f.w - 40; x += 10) ctx.lineTo(f.x + 20 + x, f.y + (f.h * (k + 0.5)) / 9 + Math.sin(x * 0.03 + k) * 7)
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(160,110,50,0.1)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      seg(ctx, 12, LINE, this.W - 12, LINE, PLAYER_COLOR[pl], 5)
      circle(ctx, this.W / 2, START_Y, R + 7)
      ctx.fillStyle = 'rgba(120,80,30,0.16)'
      ctx.fill()
    })
  }

  build3D() {
    const v = new View3D(this), f = this.field, a = 4
    for (const [p, q] of [[[f.x + a, f.y + a], [f.x + f.w - a, f.y + a]], [[f.x + a, f.y + f.h - a], [f.x + f.w - a, f.y + f.h - a]], [[f.x + a, f.y + a], [f.x + a, f.y + f.h - a]], [[f.x + f.w - a, f.y + a], [f.x + f.w - a, f.y + f.h - a]]]) {
      v.wall('#B4773F', { x: p[0], y: p[1] }, { x: q[0], y: q[1] }, 10, 16).body.castShadow = false
    }
    this.jack3 = v.add(ball('#FFFDF7', JACK))
    this.rolls = this.balls.map(b => {
      b.mesh = v.add(ball('#FFFFFF', R, spots(PLAYER_COLOR[b.pl], LIGHT[b.pl], 7, 0.07)))
      return rolling(b.mesh, R)
    })
    this.trail3 = v.trail('#FFF6E0', R * 0.6, 9)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    const near = this.phase === 'aim' || this.phase === 'wait' ? this.counting() : []
    // Rings under the balls that score right now, and how far they are.
    for (const b of near) {
      seg(ctx, b.x, b.y, this.jack.x, this.jack.y, 'rgba(255,255,255,0.75)', 3)
      circle(ctx, b.x, b.y, R + 7 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    v.at(this.jack3, this.jack)
    this.balls.forEach((b, i) => {
      const waiting = !b.played && b !== this.ball
      const left = this.balls.filter(o => o.pl === b.pl && !o.played && o !== this.ball).indexOf(b)
      const p = waiting ? this.sp(34 + left * 30, 30, b.pl) : b
      b.mesh.visible = true
      v.at(b.mesh, p, b === this.ball && this.phase === 'aim' && !this.grab ? Math.abs(Math.sin(t * 4)) * 8 : 0)
      b.mesh.scale.setScalar(waiting ? 0.62 : 1)
      if (!waiting) this.rolls[i](p)
    })
    if (this.ball) this.trail3(this.ball, 0, this.phase === 'roll')
    v.draw(ctx)
    if (this.phase === 'aim' && !this.grab && !this.over) {
      const p = this.sp(this.W / 2, START_Y + 70 + Math.sin(t * 5) * 8, this.turn)
      label(ctx, '▲', p.x, p.y, 26, { angle: this.angle(this.turn), fill: PLAYER_COLOR[this.turn] })
    }
    this.drawScore(ctx, this.score, 30, 24, this.W - 92)
    this.drawTurnBar(ctx, this.turn)
  }

  get thrown() { return this.balls.filter(b => b.played).map(b => ({ pl: b.pl, d: Math.hypot(b.x - this.jack.x, b.y - this.jack.y), b })) }

  counting() {
    const list = this.thrown, res = rules.score(list)
    return res ? list.filter(o => o.pl === res.pl).sort((a, b) => a.d - b.d).slice(0, res.points).map(o => o.b) : []
  }

  touchDown(id, x, y, pl, t) {
    if (this.phase !== 'aim' || pl !== this.turn || this.grab || this.over) return
    if (Math.hypot(x - this.ball.x, y - this.ball.y) > 70) return
    this.grab = { id, flick: new Flick() }
    this.grab.flick.add({ x, y }, t)
  }

  touchMove(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const l = this.lp(x, y, this.turn)
    Object.assign(this.ball, this.sp(Math.max(R + 12, Math.min(this.W - R - 12, l.x)), Math.max(R + 12, Math.min(LINE - R, l.y)), this.turn))
  }

  touchUp(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const v = this.grab.flick.velocity, fwd = this.turn === 0 ? -v.y : v.y
    this.grab = null
    if (fwd < 130) return
    const sp = Math.hypot(v.x, v.y), k = Math.min(MAX, sp * 0.32 + 80) / sp
    Object.assign(this.ball, { vx: v.x * k, vy: v.y * k, played: true })
    this.phase = 'roll'
    this.rollAt = this.time
    buzz(15)
  }

  tick() {
    if (this.phase !== 'roll') return
    let moving = false
    for (const b of [this.jack, ...this.balls]) {
      if (!b.on) continue
      if (speed(b) < 10) b.vx = b.vy = 0
      else moving = true
    }
    if (moving && this.time - this.rollAt < 8) return
    for (const b of [this.jack, ...this.balls]) b.vx = b.vy = 0
    this.phase = 'wait'
    const turn = rules.next(this.thrown, this.turn)
    if (turn === null) return this.after(0.8, () => this.scoreRound())
    this.after(0.4, () => {
      this.turn = turn
      this.next()
    })
  }

  scoreRound() {
    const { pl, points } = rules.score(this.thrown)
    for (const b of this.counting()) this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.white, C.yellow], 14)
    this.score[pl] += points
    this.pop(`+${points}`, { players: [pl], size: 60, color: C.yellow, hold: 0.9 })
    this.pop(`${points} for the other side`, { players: [other(pl)], size: 24, hold: 0.9 })
    this.round++
    if (this.score[pl] >= WIN) return this.finish(pl)
    this.after(1.8, () => this.startRound())
  }
}
