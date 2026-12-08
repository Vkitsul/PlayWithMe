// Keepy Up: tap the ball to kick it back up; tap off-center to send it sideways. Every kick is a point, a star
// caught by the ball is five more. Later the wind starts to blow. Let it touch the ground and the run is over.

import { buzz, sfx } from '../engine.js'
import { C, blob, circle, seg } from '../draw.js'
import { Solo } from '../solo.js'

const G = 1500, KICK = 980, R = 30, REACH = 80

export class KeepyUp extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap the ball to kick it up · do not let it land' }

  build() {
    const a = this.area
    this.floor = a.y + a.h - 40
    this.ball = { x: this.w / 2, y: a.y + a.h * 0.45, vx: 0, vy: 0, spin: 0, a: 0 }
    this.score = 0
    this.kicks = 0
    this.wind = 0
    this.star = null
    this.dead = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'meadow') }

  touchDown(id, x, y) {
    const b = this.ball
    if (!this.live || this.dead || Math.hypot(x - b.x, y - b.y) > REACH) return
    // Kicked from the side the finger is on: straight up from below, sideways from off-center.
    const off = (b.x - x) / REACH
    b.vy = -KICK * (1 - Math.abs(off) * 0.25)
    b.vx = off * 520 + b.vx * 0.2
    b.spin = off * 12
    this.kicks++
    this.score++
    this.bumpHud()
    this.puff(b.x, b.y + R, '#FFFFFF', 4, 3)
    sfx('hit')
    buzz(8)
    if (this.kicks === 15) this.say('Wind!', this.w / 2, this.area.y + 60, { size: 28, hold: 0.4 })
  }

  tick(dt) {
    const b = this.ball, a = this.area
    if (this.dead) return
    if (this.kicks >= 15) this.wind = Math.sin(this.time * 0.35) * Math.min(260, 80 + this.kicks * 4)
    b.vy += G * dt
    b.vx += this.wind * dt
    b.vx *= Math.exp(-0.3 * dt)
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.a += b.spin * dt
    if (b.x < a.x + R || b.x > a.x + a.w - R) {
      b.x = Math.max(a.x + R, Math.min(a.x + a.w - R, b.x))
      b.vx = -b.vx * 0.8
      sfx('tap')
    }
    if (b.y < a.y + R && b.vy < 0) {
      b.y = a.y + R
      b.vy = -b.vy * 0.5
    }
    if (!this.star && this.kicks >= 3 && Math.random() < dt * 0.4) this.star = { x: a.x + 40 + Math.random() * (a.w - 80), y: a.y + 60 + Math.random() * a.h * 0.35, t0: this.time }
    if (this.star && Math.hypot(this.star.x - b.x, this.star.y - b.y) < R + 16) {
      this.score += 5
      this.bumpHud()
      this.confetti(this.star.x, this.star.y, [C.yellow, C.white], 14)
      this.star = null
    }
    if (this.star && this.time - this.star.t0 > 6) this.star = null
    if (b.y > this.floor - R) {
      b.y = this.floor - R
      this.dead = true
      this.stopped = this.time
      this.shake(5)
      sfx('splat')
      buzz(30)
      this.say(`${this.kicks} kicks`, this.w / 2, this.h / 2, { size: 38, hold: 0.6 })
      this.after(1.4, () => this.finish(this.score))
    }
  }

  draw(ctx) {
    const b = this.ball, t = this.time
    if (this.star) {
      const s = this.star
      ctx.save()
      ctx.translate(s.x, s.y + Math.sin(t * 3) * 4)
      ctx.rotate(t)
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? 8 : 18
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
      }
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
    }
    if (Math.abs(this.wind) > 30) for (let k = 0; k < 5; k++) {
      const y = this.area.y + 80 + k * 90, x = ((t * this.wind * 1.5 + k * 157) % this.w + this.w) % this.w
      seg(ctx, x, y, x - Math.sign(this.wind) * 40, y, 'rgba(255,255,255,0.6)', 3)
    }
    // Shadow on the grass shrinks as the ball goes up.
    const lift = Math.max(0, (this.floor - b.y) / 600)
    ctx.beginPath()
    ctx.ellipse(b.x, this.floor, R * (1 - lift * 0.5), 7 * (1 - lift * 0.5), 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(36,33,59,0.25)'
    ctx.fill()
    circle(ctx, b.x, b.y, R)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.save()
    ctx.beginPath()
    ctx.arc(b.x, b.y, R, 0, Math.PI * 2)
    ctx.clip()
    for (let k = 0; k < 5; k++) {
      const a = b.a + (k * Math.PI * 2) / 5
      circle(ctx, b.x + Math.cos(a) * R * 0.62, b.y + Math.sin(a) * R * 0.62, R * 0.26)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    circle(ctx, b.x, b.y, R * 0.24)
    ctx.fillStyle = C.ink
    ctx.fill()
    ctx.restore()
    blob(ctx, this.w / 2 + (b.x - this.w / 2) * 0.3, this.floor - 8, 22, C.blue, { mood: this.dead ? 'sad' : 'happy', look: { x: b.x, y: b.y }, blink: t % 3.4 > 3.28 })
    this.drawHud(ctx, this.score, { extra: ['KICKS', `${this.kicks}`] })
  }
}
