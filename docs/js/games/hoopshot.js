// Hoop Shot: flick the ball up at the hoop. A basket is 2 points, 3 once you are on a streak, and one more for a
// clean swish. After twenty seconds the hoop starts to slide. 60 seconds.

import { Flick, buzz, sfx } from '../engine.js'
import { C, blob, box, circle, seg } from '../draw.js'
import { Solo } from '../solo.js'

const DURATION = 60, G = 1500, R = 19, RIM = 30, EDGE = 4

export class HoopShot extends Solo {
  get countdown() { return true }
  get hint() { return 'Flick the ball up into the hoop · keep a streak for 3 points' }

  build() {
    const a = this.area
    this.score = 0
    this.left = DURATION
    this.chain = 0
    this.hoopY = a.y + Math.min(170, a.h * 0.24)
    this.hoopX = this.w / 2
    this.floor = a.y + a.h - 70
    this.flick = new Flick()
    this.rims = [-1, 1].map(k => this.world.body({ x: this.hoopX + k * RIM, y: this.hoopY, r: EDGE, m: Infinity, e: 0.5, cat: 2 }))
    this.world.seg(a.x, a.y - 400, a.x, a.y + a.h)
    this.world.seg(a.x + a.w, a.y - 400, a.x + a.w, a.y + a.h)
    this.world.onHit = (x, y, speed, b, o) => {
      if (b === this.ball || o === this.ball) {
        this.touched = true
        if (speed > 120) sfx('hit')
      }
    }
    this.ball = this.world.body({ r: R, e: 0.6, on: false })
    this.spawn()
  }

  spawn() {
    const k = [0, -1, 1][Math.floor(Math.random() * 3)]
    Object.assign(this.ball, { x: this.w / 2 + k * this.area.w * 0.26, y: this.floor, vx: 0, vy: 0, on: false })
    this.held = null
    this.flying = false
    this.touched = false
    this.counted = false
    this.lastY = null
    this.born = this.time ?? 0
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'gym')
    const a = this.area
    box(ctx, a.x + 10, this.floor + R + 6, a.w - 20, 10, 'rgba(36,33,59,0.25)', { r: 5 })
  }

  touchDown(id, x, y) {
    const b = this.ball
    if (this.flying || this.held !== null || !this.live) return
    if (Math.hypot(x - b.x, y - b.y) > R * 3) return
    this.held = id
    this.flick.reset()
    this.flick.add({ x, y }, this.time)
  }

  touchMove(id, x, y) {
    if (this.held !== id) return
    this.flick.add({ x, y }, this.time)
    this.ball.x = Math.max(this.area.x + R, Math.min(this.area.x + this.area.w - R, x))
    this.ball.y = Math.max(this.floor - 60, Math.min(this.floor + 20, y))
  }

  touchUp(id, x, y) {
    if (this.held !== id) return
    this.held = null
    this.flick.add({ x, y }, this.time)
    const v = this.flick.velocity
    if (v.y > -500) {
      Object.assign(this.ball, { y: this.floor })
      return
    }
    // A firm flick reaches the hoop; the cap keeps the ball on screen.
    const len = Math.hypot(v.x, v.y), speed = Math.min(1500, len * 0.65)
    Object.assign(this.ball, { vx: (v.x / len) * speed, vy: (v.y / len) * speed, on: true })
    this.flying = true
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    this.left -= dt
    const b = this.ball, a = this.area
    if (DURATION - this.left > 20) {
      // The hoop slides wider and faster as time runs out.
      const k = Math.min(1, (DURATION - this.left - 20) / 30)
      this.hoopX = this.w / 2 + Math.sin((DURATION - this.left - 20) * (0.9 + k * 0.8)) * a.w * 0.3 * k
      this.rims.forEach((r, i) => (r.x = this.hoopX + (i ? 1 : -1) * RIM))
    }
    if (this.flying) {
      // The world moves the ball outside tick, so compare with where it was last frame.
      const was = this.lastY ?? b.y
      this.lastY = b.y
      b.vy += G * dt
      // On the way up the ball passes in front of the rim; it only meets it coming down.
      b.mask = b.vy > 0 ? 0xffff : 0xffff & ~2
      if (!this.counted && b.vy > 0 && was < this.hoopY && b.y >= this.hoopY && Math.abs(b.x - this.hoopX) < RIM - EDGE) this.basket()
      if (b.y > a.y + a.h + 60 || (b.y > this.floor + 40 && b.vy > 0)) {
        if (!this.counted && this.chain) {
          this.chain = 0
          this.say('Streak over', this.w / 2, this.floor - 80, { size: 22, hold: 0.2 })
        }
        this.spawn()
      }
    }
    if (this.left <= 0) {
      this.say('Time!', this.w / 2, this.h / 2, { size: 40, hold: 0.6 })
      this.finish(this.score)
    }
  }

  basket() {
    this.counted = true
    this.chain++
    const points = (this.chain >= 3 ? 3 : 2) + (this.touched ? 0 : 1)
    this.score += points
    this.bumpHud()
    this.confetti(this.hoopX, this.hoopY + 20, [C.yellow, '#FF8F3A', C.white], this.touched ? 12 : 24)
    this.say(this.touched ? `+${points}` : `Swish! +${points}`, this.hoopX, this.hoopY + 70, { size: 30, color: C.yellow, hold: 0.2 })
    buzz(20)
  }

  draw(ctx) {
    const b = this.ball, t = this.time, x = this.hoopX, y = this.hoopY, down = this.flying && b.vy > 0
    // Backboard and pole.
    box(ctx, x - 62, y - 92, 124, 84, 'rgba(255,255,255,0.92)', { stroke: C.ink, line: 4, r: 10 })
    box(ctx, x - 24, y - 50, 48, 36, null, { stroke: '#E8303F', line: 4, r: 4 })
    const ballAt = () => {
      const s = Math.min(1, (t - this.born) / 0.2)
      circle(ctx, b.x, b.y + 3, R * s)
      ctx.fillStyle = 'rgba(36,33,59,0.3)'
      ctx.fill()
      circle(ctx, b.x, b.y, R * s)
      ctx.fillStyle = '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const spin = b.x * 0.05
      ctx.save()
      ctx.beginPath()
      ctx.arc(b.x, b.y, R * s, 0, Math.PI * 2)
      ctx.clip()
      seg(ctx, b.x + Math.cos(spin) * R, b.y + Math.sin(spin) * R, b.x - Math.cos(spin) * R, b.y - Math.sin(spin) * R, C.ink, 2)
      ctx.beginPath()
      ctx.ellipse(b.x, b.y, R * 0.45 * s, R * s, spin, 0, Math.PI * 2)
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
    }
    const hoop = () => {
      for (let k = -2; k <= 2; k++) seg(ctx, x + k * 12, y, x + k * 8, y + 44, 'rgba(255,255,255,0.9)', 2.5)
      seg(ctx, x - 22, y + 22, x + 22, y + 22, 'rgba(255,255,255,0.8)', 2)
      ctx.beginPath()
      ctx.ellipse(x, y, RIM + EDGE, 7, 0, 0, Math.PI * 2)
      ctx.lineWidth = 6
      ctx.strokeStyle = '#E8303F'
      ctx.stroke()
    }
    if (down) {
      ballAt()
      hoop()
    } else {
      hoop()
      ballAt()
    }
    blob(ctx, this.w / 2, this.floor + 50, 18, C.blue, { mood: this.chain >= 3 ? 'wow' : 'happy', blink: t % 3.4 > 3.28, look: { x: b.x, y: b.y } })
    this.drawHud(ctx, this.score, { extra: ['TIME', `${Math.max(0, Math.ceil(this.left))}`] })
  }
}
