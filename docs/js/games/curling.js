// Curling: one house in the middle of the ice. Flick your stones towards it in turn; the closest ones score.
// Two ends of four stones each; the other player starts the second one.

import { Scene, PLAYERS, Flick, other, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, label } from '../draw.js'
import { THREE, View3D, puck, toon, outline } from '../three-kit.js'
import { speed } from '../physics.js'
import * as rules from '../rules/curling.js'

const STONES = 4, ENDS = 2, R = 18, START_Y = 62, MAX = 620

export class Curling extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick your stone at the target · closest stones score' }

  build() {
    this.houseR = Math.min(this.W * 0.4, this.H * 0.42)
    this.center = { x: this.w / 2, y: this.midY }
    this.score = [0, 0]
    this.end = 0
    this.starter = Math.random() < 0.5 ? 0 : 1
    this.stones = PLAYERS.flatMap(pl => Array.from({ length: STONES }, () => Object.assign(this.world.body({ r: R, m: 1, e: 0.9, damping: 0.95, on: false }), { pl, played: false, sunk: 0 })))
    this.startEnd()
  }

  startEnd() {
    for (const s of this.stones) Object.assign(s, { on: false, played: false, sunk: 0, vx: 0, vy: 0 })
    this.turn = (this.starter + this.end) % 2
    this.thrown = 0
    this.next()
  }

  /** Puts the next stone on its owner's line. */
  next() {
    this.stone = this.stones.find(s => s.pl === this.turn && !s.played)
    Object.assign(this.stone, this.sp(this.W / 2, START_Y, this.turn), { on: true, vx: 0, vy: 0 })
    this.phase = 'aim'
    this.grab = null
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#8FC7E8'
    ctx.fillRect(0, 0, this.w, this.h)
    const f = this.field
    box(ctx, f.x, f.y, f.w, f.h, '#E9F6FF', { stroke: C.ink, line: 5, r: 24 })
    for (let i = 0; i < 26; i++) {
      const x = f.x + 16 + ((i * 83) % (f.w - 60)), y = f.y + 16 + ((i * 197) % (f.h - 32))
      seg(ctx, x, y, x + 20 + (i % 4) * 8, y - 8, 'rgba(120,180,220,0.22)', 2.5)
    }
    const { x, y } = this.center
    for (const [k, fill] of [[1, '#4E9DE0'], [0.7, '#FFFFFF'], [0.42, '#FF6B7A'], [0.16, '#FFFFFF']]) {
      circle(ctx, x, y, this.houseR * k)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    seg(ctx, x, f.y + 4, x, f.y + f.h - 4, 'rgba(36,33,59,0.16)', 2)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      seg(ctx, 6, START_Y + 42, this.W - 6, START_Y + 42, PLAYER_COLOR[pl], 5)
      circle(ctx, this.W / 2, START_Y, R + 8)
      ctx.fillStyle = 'rgba(36,33,59,0.1)'
      ctx.fill()
    })
  }

  stone3(pl) {
    const g = puck('#AEB8C8', R, 13), cap = puck(PLAYER_COLOR[pl], R * 0.72, 5)
    cap.position.y = 13
    const grip = outline(new THREE.Mesh(new THREE.CapsuleGeometry(3.4, 11, 4, 10), toon(PLAYER_COLOR[pl])), [1.4, 1.14, 1.4])
    grip.rotation.x = Math.PI / 2
    grip.position.y = 25
    grip.castShadow = true
    g.add(cap, grip)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.stones3 = this.stones.map(s => v.add(this.stone3(s.pl)))
    this.trails3 = v.trail('#FFFFFF', R * 0.7, 10)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.stones.forEach((s, i) => {
      const m = this.stones3[i]
      // Waiting stones are parked in a row by their owner's corner.
      const waiting = !s.played && s !== this.stone
      m.visible = s.on || waiting || s.sunk > t - 0.4
      const left = this.stones.filter(o => o.pl === s.pl && !o.played && o !== this.stone).indexOf(s)
      v.at(m, waiting ? this.sp(24 + left * 25, 20, s.pl) : s, s === this.stone && this.phase === 'aim' && !this.grab ? Math.abs(Math.sin(t * 4)) * 7 : 0)
      m.scale.setScalar(waiting ? 0.56 : s.on ? 1 : Math.max(0.01, 1 - (t - s.sunk) / 0.4))
      m.rotation.y += speed(s) * 0.0006
    })
    if (this.stone) this.trails3(this.stone, 0, this.phase === 'slide')
    v.draw(ctx)
    // A ring around the stones that score right now.
    if (this.thrown) {
      const now = this.standing(), best = now && this.counting(now)
      for (const s of best ?? []) {
        circle(ctx, s.x, s.y, R + 6 + Math.sin(t * 5) * 1.5)
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    if (this.phase === 'aim' && !this.grab && !this.over) {
      const p = this.sp(this.W / 2, START_Y + 70 + Math.sin(t * 5) * 8, this.turn)
      label(ctx, '▲', p.x, p.y, 26, { angle: this.angle(this.turn), fill: PLAYER_COLOR[this.turn] })
    }
    for (const pl of PLAYERS) {
      const s = this.sp(this.W - 92, 20, pl)
      label(ctx, `${this.score[pl]} : ${this.score[other(pl)]}`, s.x, s.y, 24, { angle: this.angle(pl) })
    }
    this.drawTurnBar(ctx, this.turn)
  }

  standing() {
    return rules.scoreEnd(this.stones.filter(s => s.on && s.played).map(s => ({ pl: s.pl, d: this.dist(s) })), this.houseR, R)
  }

  /** The stones that make up the current points. */
  counting({ pl, points }) {
    return this.stones.filter(s => s.on && s.played && s.pl === pl).sort((a, b) => this.dist(a) - this.dist(b)).slice(0, points)
  }

  dist(s) { return Math.hypot(s.x - this.center.x, s.y - this.center.y) }

  touchDown(id, x, y, pl, t) {
    if (this.phase !== 'aim' || pl !== this.turn || this.grab) return
    if (Math.hypot(x - this.stone.x, y - this.stone.y) > 70) return
    this.grab = { id, flick: new Flick(), dx: this.stone.x - x }
    this.grab.flick.add({ x, y }, t)
  }

  touchMove(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    // The stone follows the finger behind the line.
    const l = this.lp(x, y, pl)
    Object.assign(this.stone, this.sp(Math.max(R + 4, Math.min(this.W - R - 4, l.x)), Math.max(R, Math.min(START_Y + 22, l.y)), pl))
  }

  touchUp(id, x, y, pl, t) {
    if (this.grab?.id !== id) return
    this.grab.flick.add({ x, y }, t)
    const v = this.grab.flick.velocity, fwd = pl === 0 ? -v.y : v.y
    this.grab = null
    // Too slow or backwards: not a throw yet.
    if (fwd < 130) return
    const sp = Math.hypot(v.x, v.y), k = Math.min(MAX, sp * 0.32 + 70) / sp
    Object.assign(this.stone, { vx: v.x * k, vy: v.y * k, played: true })
    this.phase = 'slide'
    this.slideAt = this.time
    buzz(15)
  }

  tick() {
    if (this.phase !== 'slide') return
    const f = this.field
    let moving = false
    for (const s of this.stones) {
      if (!s.on || !s.played) continue
      if (s.x < f.x - R * 0.3 || s.x > f.x + f.w + R * 0.3 || s.y < f.y - R * 0.3 || s.y > f.y + f.h + R * 0.3) {
        s.on = false
        s.sunk = this.time
        s.vx = s.vy = 0
        this.puff(s.x, s.y, '#FFFFFF', 12, 5)
        continue
      }
      if (speed(s) < 12) s.vx = s.vy = 0
      else moving = true
    }
    if (moving && this.time - this.slideAt < 9) return
    for (const s of this.stones) s.vx = s.vy = 0
    this.thrown++
    this.phase = 'wait'
    this.turn = other(this.turn)
    if (this.thrown < STONES * 2) return this.after(0.35, () => this.next())
    this.after(0.8, () => this.scoreEnd())
  }

  scoreEnd() {
    const res = this.standing()
    if (res) {
      this.score[res.pl] += res.points
      this.pop(`+${res.points}`, { players: [res.pl], size: 60, color: C.yellow, hold: 1 })
      for (const s of this.counting(res)) this.confetti(s.x, s.y, [PLAYER_COLOR[res.pl], C.white, C.yellow], 14)
    } else this.pop('No points', { size: 36, hold: 0.8 })
    this.stone = null
    this.end++
    if (this.end >= ENDS) return this.finish(leader(this.score))
    this.after(1.8, () => {
      this.pop('Second end', { size: 36, color: C.yellow })
      this.startEnd()
    })
  }
}
