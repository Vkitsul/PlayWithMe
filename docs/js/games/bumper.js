// Bumper Cars: one rink, a balloon tied to the back of each car. Drag to steer; ram the other car's balloon to pop it.
// First to 5 pops.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, seg } from '../draw.js'
import { clampSpeed } from '../physics.js'
import { Sticks } from '../stick.js'

const WIN = 5, R = 25, PUSH = 700, TOP = 260, TURN = 4.2, SAFE = 1.6, BALLOON = 15

export class BumperCars extends Scene {
  get hint() { return 'Drag to drive · bump the balloon behind the other car' }
  get crowd() { return [[44, this.W]] }

  build() {
    const f = this.field
    this.sticks = new Sticks()
    this.score = [0, 0]
    this.cars = PLAYERS.map(pl => this.world.body({ r: R, m: 2, e: 0.9, damping: 1.4 }))
    this.heading = [0, 0]
    this.safe = [0, 0]
    this.grow = [1, 1]
    this.locked = true
    this.inset = 10
    const x0 = f.x + this.inset, y0 = f.y + this.inset, x1 = f.x + f.w - this.inset, y1 = f.y + f.h - this.inset
    for (const [ax, ay, bx, by] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) this.world.seg(ax, ay, bx, by)
    // Two padded posts in the middle to drive around.
    this.posts = [-1, 1].map(k => this.world.body({ x: this.w / 2 + k * this.W * 0.24, y: this.midY, r: 22, m: Infinity, e: 1.2 }))
    this.place()
  }

  place() {
    PLAYERS.forEach(pl => {
      Object.assign(this.cars[pl], this.sp(this.W / 2, this.H * 0.3, pl), { vx: 0, vy: 0 })
      this.heading[pl] = this.angle(pl) - Math.PI / 2
    })
  }

  begin() { this.locked = false }

  balloon(pl) {
    const c = this.cars[pl], a = this.heading[pl] + Math.PI, wob = Math.sin(this.time * 5 + pl) * 0.15
    return { x: c.x + Math.cos(a + wob) * (R + 18), y: c.y + Math.sin(a + wob) * (R + 18) }
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    for (const pl of PLAYERS) {
      this.safe[pl] = Math.max(0, this.safe[pl] - dt)
      this.grow[pl] = Math.min(1, this.grow[pl] + dt / SAFE)
    }
    if (this.locked) return
    for (const pl of PLAYERS) {
      const c = this.cars[pl], v = this.sticks.vec(pl), k = Math.min(1, Math.hypot(v.x, v.y))
      if (k > 0) {
        // Steer towards the stick, then drive the way the car faces.
        const want = Math.atan2(v.y, v.x), d = Math.atan2(Math.sin(want - this.heading[pl]), Math.cos(want - this.heading[pl]))
        this.heading[pl] += Math.max(-TURN * dt, Math.min(TURN * dt, d))
        const go = k * Math.max(0.25, Math.cos(d))
        c.vx += Math.cos(this.heading[pl]) * PUSH * go * dt
        c.vy += Math.sin(this.heading[pl]) * PUSH * go * dt
      }
      clampSpeed(c, TOP)
    }
    for (const pl of PLAYERS) {
      const o = other(pl), c = this.cars[pl], b = this.balloon(o)
      if (this.safe[o] > 0 || Math.hypot(c.x - b.x, c.y - b.y) > R + BALLOON - 2) continue
      this.score[pl]++
      this.safe[o] = SAFE
      this.grow[o] = 0
      this.joy = { pl, t: this.time, x: b.x, y: b.y }
      this.confetti(b.x, b.y, [PLAYER_COLOR[o], C.white, C.yellow], 24)
      this.pop('POP!', { players: [pl], size: 44, color: C.yellow, hold: 0.3 })
      this.pop('Popped!', { players: [o], size: 34, color: C.red, hold: 0.3 })
      sfx('boom')
      buzz(50)
      this.shake(6)
      if (this.score[pl] >= WIN) return this.finish(pl)
    }
  }

  impact(x, y, speed, a, b) {
    super.impact(x, y, speed, a, b)
    if (speed > 120) buzz(Math.min(30, speed / 10))
  }

  drawStatic(ctx) {
    const f = this.field, i = this.inset
    this.ground(ctx, 'carnival')
    box(ctx, f.x - 4, f.y - 4, f.w + 8, f.h + 8, '#FFE14D', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, f.x + i - 2, f.y + i - 2, f.w - 2 * i + 4, f.h - 2 * i + 4, C.ink, { r: 18 })
    box(ctx, f.x + i, f.y + i, f.w - 2 * i, f.h - 2 * i, '#5B4FA8', { r: 16 })
    // A shiny floor with stars.
    for (let k = 0; k < 26; k++) {
      const x = f.x + 30 + ((k * 137) % (f.w - 60)), y = f.y + 30 + ((k * 263) % (f.h - 60)), s = 4 + (k % 3) * 2
      ctx.beginPath()
      for (let p = 0; p < 10; p++) {
        const a = -Math.PI / 2 + (p * Math.PI) / 5, r = p % 2 ? s * 0.45 : s
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      }
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.fill()
    }
    for (let k = 0; k < 8; k++) box(ctx, f.x + i + 10, f.y + i + 10 + k * 34, f.w - 2 * i - 20, 6, 'rgba(255,255,255,0.05)', { r: 3 })
    // Checkered rubber band all round.
    for (let k = 0; k < 40; k++) {
      const t = k / 40, onTop = t < 0.5, x = f.x + ((t * 2) % 1) * f.w
      box(ctx, x, onTop ? f.y - 2 : f.y + f.h - 6, f.w / 20 - 2, 8, k % 2 ? C.red : C.white, { r: 3 })
    }
    for (const p of this.posts) {
      circle(ctx, p.x, p.y + 4, p.r)
      ctx.fillStyle = 'rgba(0,0,0,0.3)'
      ctx.fill()
      for (const [r, fill] of [[p.r, C.ink], [p.r - 3, '#FF8F3A'], [p.r - 9, '#FFC93D']]) {
        circle(ctx, p.x, p.y, r)
        ctx.fillStyle = fill
        ctx.fill()
      }
    }
  }

  drawCar(ctx, pl) {
    const c = this.cars[pl], a = this.heading[pl], b = this.balloon(pl), t = this.time
    // The string and the balloon trail behind.
    const tail = { x: c.x + Math.cos(a + Math.PI) * R * 0.8, y: c.y + Math.sin(a + Math.PI) * R * 0.8 }
    const g = this.grow[pl], br = BALLOON * (0.2 + 0.8 * g)
    if (g > 0.05) {
      seg(ctx, tail.x, tail.y, b.x, b.y, C.ink, 2)
      circle(ctx, b.x, b.y, br)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, b.x - br * 0.35, b.y - br * 0.35, br * 0.25)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fill()
    }
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(a + Math.PI / 2)
    if (this.safe[pl] > 0 && Math.floor(t * 10) % 2) ctx.globalAlpha = 0.55
    box(ctx, -R, -R + 4, 2 * R, 2 * R, 'rgba(0,0,0,0.35)', { r: R * 0.6 })
    box(ctx, -R, -R, 2 * R, 2 * R, '#2B2B3A', { stroke: C.ink, line: 3, r: R * 0.6 })
    box(ctx, -R + 5, -R + 5, 2 * R - 10, 2 * R - 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: R * 0.45 })
    box(ctx, -R * 0.55, -R + 2, R * 1.1, 6, C.yellow, { r: 3 })
    ctx.globalAlpha = 1
    ctx.restore()
    const o = this.cars[other(pl)]
    blob(ctx, c.x, c.y, R * 0.5, PLAYER_COLOR[pl], { angle: a + Math.PI / 2, look: o, blink: (t + pl) % 3.7 > 3.58, mood: this.safe[pl] > SAFE - 0.6 ? 'sad' : 'happy' })
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.drawCar(ctx, pl)
    this.sticks.draw(ctx)
    this.drawScore(ctx, this.score, 36, 28)
  }
}
