// Penalty Kicks: one kicks, the other keeps goal at the same time. Flick the ball, bending your finger's path bends
// the shot; the keeper slides. Five kicks each (rules/penalty.js), then sudden death.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, label } from '../draw.js'
import { View3D, ball, blob, puck, rolling, spots } from '../three-kit.js'
import { decided, KICKS } from '../rules/penalty.js'

const BALL_R = 14, KEEPER_R = 24, GOAL_Y = 44, KEEPER_V = 190, TIME = 7
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class PenaltyKicks extends Scene {
  get hint() { return 'Kicker: flick the ball, bend it for a curve · Keeper: slide to save' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.goal = this.W * 0.42
    this.shots = [[], []]
    this.kicker = Math.random() < 0.5 ? 0 : 1
    this.phase = 'wait'
    this.path = []
    this.keeper = { x: this.W / 2, want: this.W / 2, vx: 0, vy: 0 }
    this.placeBall()
  }

  begin() { this.next(this.kicker) }

  get saver() { return other(this.kicker) }
  placeBall() { this.ball = { ...this.sp(this.W / 2, this.H * 0.72, this.kicker), vx: 0, vy: 0, bend: 0, z: 0 } }

  next(kicker) {
    this.kicker = kicker
    this.phase = 'aim'
    this.left = TIME
    this.finger = null
    Object.assign(this.keeper, { x: this.W / 2, want: this.W / 2 })
    this.placeBall()
    this.pop('Your kick!', { players: [kicker], size: 38, color: C.yellow, hold: 0.5 })
    this.pop('Save it!', { players: [this.saver], size: 38, hold: 0.5 })
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const f = this.field, n = 14, sh = (f.h + 8) / n
    box(ctx, f.x - 5, f.y - 4, f.w + 10, f.h + 8, '#3FAE62', { stroke: C.ink, line: 5, r: 22 })
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(f.x - 5, f.y - 4, f.w + 10, f.h + 8, 22)
    ctx.clip()
    for (let i = 0; i < n; i += 2) box(ctx, f.x - 5, f.y - 4 + i * sh, f.w + 10, sh, '#37A257')
    ctx.restore()
    const chalk = 'rgba(255,255,255,0.85)'
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const { W, H, goal: g } = this
      seg(ctx, -12, GOAL_Y, W + 12, GOAL_Y, chalk, 4)
      box(ctx, W * 0.04, GOAL_Y, W * 0.92, H * 0.34, null, { stroke: chalk, line: 4 })
      box(ctx, W * 0.22, GOAL_Y, W * 0.56, H * 0.14, null, { stroke: chalk, line: 4 })
      circle(ctx, W / 2, H * 0.72, 6)
      ctx.fillStyle = chalk
      ctx.fill()
      box(ctx, W / 2 - g, 2, g * 2, GOAL_Y - 2, 'rgba(255,255,255,0.22)', { stroke: C.white, line: 3, r: 8 })
      for (let x = W / 2 - g + 12; x < W / 2 + g; x += 12) seg(ctx, x, 4, x, GOAL_Y, 'rgba(255,255,255,0.45)', 1.5)
      for (let y = 12; y < GOAL_Y; y += 11) seg(ctx, W / 2 - g, y, W / 2 + g, y, 'rgba(255,255,255,0.45)', 1.5)
    })
    seg(ctx, 0, this.midY, this.w, this.midY, chalk, 4)
  }

  build3D() {
    const v = new View3D(this)
    this.ball3 = v.add(ball('#FFFFFF', BALL_R, spots('#FFFFFF', '#24213B', 10, 0.07)))
    this.roll3 = rolling(this.ball3, BALL_R)
    this.trail3 = v.trail('#FFFFFF', BALL_R)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], KEEPER_R, this.angle(pl))))
    for (const pl of PLAYERS) {
      for (const k of [-1, 1]) v.add(v.at(puck('#FFFDF7', 7, 46), this.sp(this.W / 2 + k * this.goal, GOAL_Y, pl)))
      const bar = v.wall('#FFFDF7', this.sp(this.W / 2 - this.goal, GOAL_Y, pl), this.sp(this.W / 2 + this.goal, GOAL_Y, pl), 7, 7)
      bar.position.y = 42
    }
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.ball, t = this.time, k = this.keeper
    const keep = this.sp(k.x, GOAL_Y + 8, this.saver), kick = this.blobs3[this.kicker], save = this.blobs3[this.saver]
    v.at(save, { ...keep, vx: k.vx, vy: 0, hitAt: k.hitAt, hitBy: 1 })
    save.look(b.x - keep.x, b.y - keep.y)
    // The kicker waits behind the ball and runs up as it goes.
    const run = this.phase === 'aim' ? 0 : Math.min(1, (t - (this.kickedAt ?? t)) / 0.15)
    const spot = this.sp(this.W / 2, this.H * 0.72 - 62 + run * 22, this.kicker)
    v.at(kick, { ...spot, vx: 0, vy: 0 })
    kick.look(keep.x - spot.x, keep.y - spot.y)
    v.at(this.ball3, b, b.z)
    this.roll3(b)
    this.trail3(b, b.z, this.phase === 'fly')
    v.draw(ctx)
    if (this.phase === 'aim' && this.finger !== null && this.path.length > 1) {
      ctx.beginPath()
      for (const q of this.path) ctx.lineTo(q.x, q.y)
      ctx.lineWidth = 8
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      // Both scorecards along the halfway line, mine nearer to me.
      ;[pl, other(pl)].forEach((who, line) => {
        const s = this.shots[who], n = Math.max(KICKS, s.length), from = Math.max(0, n - 7)
        for (let i = from; i < n; i++) {
          const p = this.sp(this.W - 20 - (n - 1 - i) * 21, this.H - 38 + line * 20, pl)
          circle(ctx, p.x, p.y, 8.5)
          ctx.fillStyle = s[i] === undefined ? 'rgba(36,33,59,0.3)' : s[i] ? PLAYER_COLOR[who] : '#FFFDF7'
          ctx.fill()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = s[i] === undefined ? PLAYER_COLOR[who] : C.ink
          ctx.stroke()
          if (s[i] !== undefined) label(ctx, s[i] ? '✓' : '✗', p.x, p.y, 13, { angle, outline: null, fill: s[i] ? C.white : C.ink })
        }
      })
    }
    if (this.phase === 'aim') this.drawClock(ctx, this.left, TIME, 30, this.H - 34, 15)
  }

  touchDown(id, x, y, pl) {
    if (pl === this.saver) this.keeper.want = this.lp(x, y, pl).x
    else if (this.phase === 'aim' && this.finger === null) {
      this.finger = id
      this.path = [{ x, y, t: this.time }]
    }
  }

  touchMove(id, x, y, pl) {
    if (pl === this.saver) this.keeper.want = this.lp(x, y, pl).x
    else if (id === this.finger) this.path.push({ x, y, t: this.time })
  }

  touchUp(id, x, y, pl) {
    if (id !== this.finger) return
    this.finger = null
    if (this.phase !== 'aim') return
    // Only the last part of the finger's path is the kick.
    const path = this.path.filter(q => this.time - q.t < 0.3), a = path[0], z = path[path.length - 1]
    if (!a || path.length < 3 || z.t <= a.t) return
    const l0 = this.lp(a.x, a.y, pl), l1 = this.lp(z.x, z.y, pl), dx = l1.x - l0.x, dy = l1.y - l0.y
    if (dy < 24) return
    const mid = path[Math.floor(path.length / 2)], m = this.lp(mid.x, mid.y, pl)
    const early = Math.atan2(m.x - l0.x, m.y - l0.y), late = Math.atan2(l1.x - m.x, l1.y - m.y)
    const curl = clamp(Number.isFinite(late - early) ? late - early : 0, -0.55, 0.55)
    this.kick(Math.atan2(dx, dy) - curl * 0.45, clamp((Math.hypot(dx, dy) / (z.t - a.t)) * 0.95, 600, 1060), curl)
  }

  /** Kicks at `angle` from straight ahead (to the kicker's right), bending by `curl`. */
  kick(angle, speed, curl) {
    const a = clamp(angle, -0.8, 0.8), s = this.sv(Math.sin(a) * speed, Math.cos(a) * speed, this.kicker)
    Object.assign(this.ball, { vx: s.x, vy: s.y, bend: (this.kicker ? -1 : 1) * curl * speed * 1.5, t0: this.time })
    this.phase = 'fly'
    this.kickedAt = this.time
    this.puff(this.ball.x, this.ball.y, '#DFF5D0', 10, 5)
    sfx('hit')
    buzz(22)
  }

  tick(dt) {
    const k = this.keeper, was = k.x
    k.x += clamp(clamp(k.want, KEEPER_R, this.W - KEEPER_R) - k.x, -KEEPER_V * dt, KEEPER_V * dt)
    k.vx = ((this.saver ? -1 : 1) * (k.x - was)) / Math.max(dt, 1e-4)
    if (this.phase === 'aim') {
      this.left -= dt
      // Too slow: the ball dribbles off by itself.
      if (this.left <= 0) this.kick((Math.random() - 0.5) * 0.3, 600, 0)
      return
    }
    if (this.phase === 'wait') return
    const b = this.ball
    b.vx += b.bend * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.z = this.phase === 'fly' ? Math.sin(Math.min(1, (this.time - b.t0) * 1.6) * Math.PI) * 16 : Math.max(0, b.z - 60 * dt)
    if (this.phase === 'done') {
      const f = Math.exp(-3 * dt)
      b.vx *= f
      b.vy *= f
      return
    }
    const keep = this.sp(k.x, GOAL_Y + 8, this.saver), dx = b.x - keep.x, dy = b.y - keep.y, d = Math.hypot(dx, dy)
    if (d < KEEPER_R + BALL_R) {
      const n = { x: dx / d, y: dy / d }, v = b.vx * n.x + b.vy * n.y
      b.vx = (b.vx - 2 * v * n.x) * 0.4
      b.vy = (b.vy - 2 * v * n.y) * 0.4
      k.hitAt = this.time
      this.spark(b.x, b.y, 0.9)
      return this.result(false, 'Saved!')
    }
    const l = this.lp(b.x, b.y, this.saver)
    for (const s of [-1, 1]) {
      const px = l.x - (this.W / 2 + s * this.goal), py = l.y - GOAL_Y
      if (Math.hypot(px, py) < BALL_R + 6) {
        b.vx *= -0.35
        b.vy *= -0.45
        this.spark(b.x, b.y, 1)
        return this.result(false, 'Post!')
      }
    }
    if (l.y < GOAL_Y - 6) return this.result(Math.abs(l.x - this.W / 2) < this.goal, 'Wide!')
    if (l.x < -30 || l.x > this.W + 30) this.result(false, 'Wide!')
  }

  result(goal, why) {
    const pl = this.kicker, b = this.ball
    this.phase = 'done'
    b.bend = 0
    this.shots[pl].push(goal)
    if (goal) {
      b.vx *= 0.25
      b.vy *= 0.25
      this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.white, C.yellow], 32)
      this.pop('GOAL!', { players: [pl], size: 60, color: C.yellow, burst: C.purple })
      this.pop('Goal…', { players: [this.saver], size: 34 })
    } else {
      this.joy = { pl: this.saver, t: this.time }
      this.pop(why, { players: [this.saver], size: 50, color: C.yellow })
      this.pop(why, { players: [pl], size: 36 })
      sfx(why === 'Wide!' ? 'splat' : 'big')
      this.shake(5)
    }
    buzz(40)
    const w = decided(this.shots)
    if (w !== null) return this.after(0.5, () => this.finish(w))
    this.after(1.5, () => this.next(other(pl)))
  }
}
