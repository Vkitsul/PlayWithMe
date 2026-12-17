// Comet Dodge: drag anywhere to fly your blob around and grab the stars that pop up. Comets streak across the sky,
// more and faster as time goes on. One hit ends the run.

import { buzz, sfx } from '../engine.js'
import { C, blob, circle, disc, label } from '../draw.js'
import { Solo } from '../solo.js'

const R = 15, CR = 13, STAR = 16

export class CometDodge extends Solo {
  get countdown() { return true }
  get hint() { return 'Drag to fly · grab stars, dodge comets' }

  build() {
    const a = this.area
    this.me = { x: this.w / 2, y: a.y + a.h * 0.6 }
    this.comets = []
    this.stars = []
    this.points = 0
    this.drag = null
    this.nextComet = 1
    this.dots = Array.from({ length: 60 }, () => ({ x: Math.random() * this.w, y: Math.random() * this.h, r: Math.random() * 1.6 + 0.5 }))
    this.addStar()
  }

  /** A star somewhere in the play area, not right on top of the blob. */
  addStar() {
    const a = this.area
    let x, y
    do {
      x = a.x + 30 + Math.random() * (a.w - 60)
      y = a.y + 30 + Math.random() * (a.h - 60)
    } while (Math.hypot(x - this.me.x, y - this.me.y) < 120)
    this.stars.push({ x, y, born: this.time })
  }

  /** A comet from a random edge, aimed near the blob, faster with every star. */
  addComet() {
    const a = this.area, side = Math.floor(Math.random() * 4), s = 170 + this.points * 9 + Math.random() * 60
    const x = side === 0 ? a.x - 30 : side === 1 ? a.x + a.w + 30 : a.x + Math.random() * a.w
    const y = side === 2 ? a.y - 30 : side === 3 ? a.y + a.h + 30 : a.y + Math.random() * a.h
    const tx = this.me.x + (Math.random() - 0.5) * 160, ty = this.me.y + (Math.random() - 0.5) * 160
    const d = Math.hypot(tx - x, ty - y) || 1
    this.comets.push({ x, y, vx: ((tx - x) / d) * s, vy: ((ty - y) / d) * s, tail: [] })
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#1C2A64'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  touchDown(id, x, y) { if (!this.drag) this.drag = { id, x, y } }

  touchMove(id, x, y) {
    const d = this.drag, m = this.me, a = this.area
    if (d?.id !== id || this.dead || this.t0 === undefined) return
    // The blob follows the finger's moves, so the finger never covers it.
    m.x = Math.max(a.x + R, Math.min(a.x + a.w - R, m.x + (x - d.x) * 1.2))
    m.y = Math.max(a.y + R, Math.min(a.y + a.h - R, m.y + (y - d.y) * 1.2))
    Object.assign(d, { x, y })
  }

  touchUp(id) { if (this.drag?.id === id) this.drag = null }

  tick(dt) {
    if (this.dead || this.t0 === undefined) return
    const m = this.me, a = this.area
    if ((this.nextComet -= dt) <= 0) {
      this.addComet()
      this.nextComet = Math.max(0.35, 1.3 - this.points * 0.04) * (0.7 + Math.random() * 0.6)
    }
    for (const c of this.comets) {
      c.tail.unshift({ x: c.x, y: c.y })
      if (c.tail.length > 10) c.tail.pop()
      c.x += c.vx * dt
      c.y += c.vy * dt
      if (Math.hypot(c.x - m.x, c.y - m.y) < R + CR - 3) return this.hit()
    }
    this.comets = this.comets.filter(c => c.x > a.x - 80 && c.x < a.x + a.w + 80 && c.y > a.y - 80 && c.y < a.y + a.h + 80)
    for (const s of this.stars) {
      if (Math.hypot(s.x - m.x, s.y - m.y) > R + STAR) continue
      s.got = true
      this.points++
      this.bumpHud()
      this.confetti(s.x, s.y, [C.yellow, C.white], 12)
      sfx('pop')
      buzz(8)
    }
    if (this.stars.some(s => s.got)) {
      this.stars = this.stars.filter(s => !s.got)
      this.addStar()
    }
  }

  hit() {
    this.dead = true
    this.shake(8)
    this.puff(this.me.x, this.me.y, '#FFFFFF', 16, 8)
    sfx('boom')
    buzz(40)
    this.say('Bonk!', this.w / 2, this.h / 2, { size: 38, color: '#FF7A85', hold: 0.8 })
    this.after(1.4, () => this.finish(this.points))
  }

  draw(ctx) {
    const t = this.time, m = this.me
    for (const d of this.dots) {
      circle(ctx, d.x, d.y, d.r)
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t * 2 + d.x)})`
      ctx.fill()
    }
    // A moon and a ringed planet far behind.
    const far = this.area.y + 130
    disc(ctx, this.w * 0.82, far, 30, '#3A4C96', 0, false)
    for (const [x, y, r] of [[-9, -6, 7], [10, 6, 5], [-4, 13, 4]]) disc(ctx, this.w * 0.82 + x, far + y, r, '#2F3F82', 0, false)
    disc(ctx, this.w * 0.14, this.h * 0.7, 44, '#39408F', 0, false)
    ctx.beginPath()
    ctx.ellipse(this.w * 0.14, this.h * 0.7, 68, 16, -0.3, 0, Math.PI * 2)
    ctx.lineWidth = 6
    ctx.strokeStyle = 'rgba(140,150,230,0.4)'
    ctx.stroke()
    for (const s of this.stars) {
      const grow = Math.min(1, (t - s.born) * 4)
      label(ctx, '★', s.x, s.y + Math.sin(t * 3 + s.x) * 3, STAR * 2 * grow + 1, { fill: C.yellow })
    }
    for (const c of this.comets) {
      c.tail.forEach((p, k) => {
        circle(ctx, p.x, p.y, CR * (1 - k / 11))
        ctx.fillStyle = `rgba(255,170,80,${0.5 - k * 0.045})`
        ctx.fill()
      })
      disc(ctx, c.x, c.y, CR, '#C98B6B', 3, false)
      for (const [k, r] of [[0, 4], [2.2, 3], [4.1, 2.5]]) disc(ctx, c.x + Math.cos(k + t * 4) * 6, c.y + Math.sin(k + t * 4) * 6, r, '#8F5B45', 0, false)
    }
    if (!this.dead) blob(ctx, m.x, m.y, R, '#7FE0A8', { look: this.stars[0], blink: t % 3 > 2.9 })
    this.drawHud(ctx, this.points, { title: 'STARS' })
  }
}
