// Marbles: flick your big marble at the ring. Every marble you knock out is yours, and you shoot again (two shots a
// turn at most). First to 5 of 9.

import { Scene, PLAYERS, Flick, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, ball, canvasTexture, rolling } from '../three-kit.js'
import { clampSpeed, speed } from '../physics.js'

const COUNT = 9, WIN = 5, R = 12.5, BIG = 17, MAX = 640, SHOTS = 2
const SWIRLS = [['#FFC93D', '#FF8F3A'], ['#6CCB86', '#E9F56B'], ['#B884DC', '#FF9AD5'], ['#54D3D8', '#FFFDF7'], ['#FF9AD5', '#FFC93D'], ['#8A7CE0', '#8FE3FF'], ['#FF8F3A', '#FFF3B0'], ['#3FC7A0', '#8A7CE0'], ['#FFFDF7', '#FF8F3A']]

export class Marbles extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick your marble · what leaves the ring is yours' }

  build() {
    const f = this.field
    this.ring = Math.min(this.W * 0.42, this.H * 0.44)
    this.center = { x: this.w / 2, y: this.midY }
    this.home = Math.max(BIG + 26, Math.min(this.H - this.ring - BIG - 8, this.H * 0.36))
    this.score = [0, 0]
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.marbles = Array.from({ length: COUNT }, (_, i) => {
      const a = ((i - 1) * Math.PI) / 4, d = i ? this.ring * 0.34 : 0
      return Object.assign(this.world.body({ x: this.center.x + Math.cos(a) * d, y: this.center.y + Math.sin(a) * d, r: R, m: 0.8, e: 0.85, damping: 1.5 }), { won: null })
    })
    this.shooters = PLAYERS.map(() => this.world.body({ r: BIG, m: 1, e: 0.9, damping: 1.15, on: false }))
    const a = 6
    this.world.seg(f.x + a, f.y + a, f.x + f.w - a, f.y + a)
    this.world.seg(f.x + a, f.y + f.h - a, f.x + f.w - a, f.y + f.h - a)
    this.world.seg(f.x + a, f.y + a, f.x + a, f.y + f.h - a)
    this.world.seg(f.x + f.w - a, f.y + a, f.x + f.w - a, f.y + f.h - a)
    this.next(SHOTS)
  }

  get shooter() { return this.shooters[this.turn] }

  next(shots) {
    this.shots = shots
    for (const pl of PLAYERS) Object.assign(this.shooters[pl], this.sp(this.W / 2, this.home, pl), { vx: 0, vy: 0, on: pl === this.turn })
    this.phase = 'aim'
    this.grab = null
    this.gained = 0
  }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const { x, y } = this.center, r = this.ring
    circle(ctx, x, y + 5, r + 10)
    ctx.fillStyle = 'rgba(36,33,59,0.25)'
    ctx.fill()
    circle(ctx, x, y, r + 8)
    ctx.fillStyle = C.ink
    ctx.fill()
    circle(ctx, x, y, r + 4)
    ctx.fillStyle = '#FFFDF7'
    ctx.fill()
    circle(ctx, x, y, r - 3)
    ctx.fillStyle = '#E3B778'
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let i = 0; i < 90; i++) {
      circle(ctx, x - r + ((i * 83) % (r * 2)), y - r + ((i * 149) % (r * 2)), 1.6 + (i % 4))
      ctx.fillStyle = i % 2 ? 'rgba(130,80,30,0.16)' : 'rgba(255,255,255,0.2)'
      ctx.fill()
    }
    ctx.restore()
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.home, pl)
      circle(ctx, p.x, p.y, BIG + 8)
      ctx.fillStyle = PLAYER_COLOR[pl] + '55'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      // Where the marbles you won are kept.
      const t = this.sp(this.W / 2, 34, pl)
      box(ctx, t.x - 98, t.y - 18, 196, 42, 'rgba(36,33,59,0.35)', { r: 21 })
      box(ctx, t.x - 98, t.y - 22, 196, 42, '#C98A4B', { stroke: C.ink, line: 4, r: 21 })
      for (let i = 0; i < WIN; i++) {
        const q = this.slot(pl, i)
        circle(ctx, q.x, q.y, R + 2)
        ctx.fillStyle = 'rgba(36,33,59,0.28)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    }
  }

  slot(pl, i) { return this.sp(this.W / 2 + (i - (WIN - 1) / 2) * 36, 34, pl) }

  swirl([base, band]) {
    return canvasTexture(256, 128, (c, w, h) => {
      c.fillStyle = base
      c.fillRect(0, 0, w, h)
      for (const [dy, color, lw] of [[0.3, '#FFFFFF', 10], [0.5, band, 30], [0.72, '#FFFFFF', 8]]) {
        c.beginPath()
        for (let x = 0; x <= w; x += 8) c.lineTo(x, h * dy + Math.sin((x / w) * Math.PI * 4) * h * 0.16)
        c.lineWidth = lw
        c.strokeStyle = color
        c.stroke()
      }
    })
  }

  build3D() {
    const v = new View3D(this)
    this.marbles.forEach((m, i) => {
      m.mesh = v.add(ball('#FFFFFF', R, this.swirl(SWIRLS[i])))
      m.roll = rolling(m.mesh, R)
    })
    this.shooters.forEach((s, pl) => {
      s.mesh = v.add(ball('#FFFFFF', BIG, this.swirl([PLAYER_COLOR[pl], pl ? '#FFB3BC' : '#A9CBFF'])))
      s.roll = rolling(s.mesh, BIG)
    })
    this.trail3 = v.trail('#FFFFFF', BIG * 0.7, 10)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const m of this.marbles) {
      if (m.won === null) {
        v.at(m.mesh, m)
        m.roll(m)
        continue
      }
      const k = Math.min(1, (t - m.t0) / 0.7), e = k * k * (3 - 2 * k)
      const p = { x: m.x + (m.to.x - m.x) * e, y: m.y + (m.to.y - m.y) * e }
      v.at(m.mesh, p, Math.sin(k * Math.PI) * 120 + (this.over && this.won === m.won ? Math.abs(Math.sin(t * 7 + m.n)) * 12 : 0))
      m.roll(p)
    }
    this.shooters.forEach((s, pl) => {
      s.mesh.visible = s.on
      v.at(s.mesh, s, pl === this.turn && this.phase === 'aim' && !this.grab ? Math.abs(Math.sin(t * 4)) * 8 : 0)
      if (s.on) s.roll(s)
    })
    this.trail3(this.shooter, 0, this.phase === 'roll')
    v.draw(ctx)
    if (this.phase === 'aim' && !this.grab && !this.over) {
      const p = this.sp(this.W / 2, this.home + 44 + Math.sin(t * 5) * 7, this.turn)
      label(ctx, '▲', p.x, p.y, 24, { angle: this.angle(this.turn), fill: PLAYER_COLOR[this.turn] })
      const q = this.sp(this.W * 0.84, this.home - 4, this.turn)
      label(ctx, `${this.shots} shot${this.shots > 1 ? 's' : ''}`, q.x, q.y, 18, { angle: this.angle(this.turn) })
    }
    this.drawTurnBar(ctx, this.turn)
  }

  touchDown(id, x, y, pl, t) {
    const s = this.shooter
    if (this.phase !== 'aim' || pl !== this.turn || this.grab || this.over) return
    if (Math.hypot(x - s.x, y - s.y) > 70) return
    this.grab = { id, flick: new Flick() }
    this.grab.flick.add({ x, y }, t)
  }

  touchMove(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    // The marble follows the finger, but stays outside the ring.
    const l = this.lp(x, y, this.turn), px = Math.max(BIG + 10, Math.min(this.W - BIG - 10, l.x))
    const dx = px - this.W / 2, r = this.ring + BIG + 8
    const top = Math.abs(dx) < r ? this.H - Math.sqrt(r * r - dx * dx) : this.H * 0.6
    Object.assign(this.shooter, this.sp(px, Math.max(BIG + 8, Math.min(top, this.home + 34, l.y)), this.turn))
  }

  touchUp(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const v = this.grab.flick.velocity, fwd = this.turn === 0 ? -v.y : v.y
    this.grab = null
    if (fwd < 130) return
    const sp = Math.hypot(v.x, v.y), k = Math.min(MAX, sp * 0.36 + 120) / sp
    Object.assign(this.shooter, { vx: v.x * k, vy: v.y * k })
    this.phase = 'roll'
    this.rollAt = this.time
    buzz(15)
  }

  tick() {
    if (this.phase !== 'roll') return
    const pl = this.turn
    let moving = false
    for (const b of [...this.marbles, this.shooter]) {
      if (!b.on) continue
      clampSpeed(b, MAX)
      if (speed(b) < 12) b.vx = b.vy = 0
      else moving = true
    }
    for (const m of this.marbles) {
      if (m.won !== null || Math.hypot(m.x - this.center.x, m.y - this.center.y) < this.ring + R * 0.4) continue
      const n = this.score[pl]++
      Object.assign(m, { won: pl, n, on: false, vx: 0, vy: 0, t0: this.time, to: this.slot(pl, Math.min(n, WIN - 1)) })
      this.gained++
      this.spark(m.x, m.y, 0.8, C.yellow)
      sfx('pop')
      buzz(14)
    }
    if (this.score[pl] >= WIN) {
      this.phase = 'done'
      this.pop('5 marbles!', { players: [pl], size: 46, color: C.yellow, hold: 1 })
      for (const m of this.marbles) if (m.won === pl) this.confetti(m.to.x, m.to.y, [PLAYER_COLOR[pl], C.white, C.yellow], 8)
      return this.finish(pl)
    }
    if (moving && this.time - this.rollAt < 7) return
    for (const b of [...this.marbles, this.shooter]) b.vx = b.vy = 0
    this.phase = 'wait'
    const again = this.gained > 0 && this.shots > 1
    if (this.gained) this.pop(again ? `+${this.gained} · again!` : `+${this.gained}`, { players: [pl], size: 40, color: C.yellow, hold: 0.3 })
    this.after(0.6, () => {
      if (!again) this.turn = other(pl)
      this.next(again ? this.shots - 1 : SHOTS)
    })
  }
}
