// Sky Stack: a block swings across; tap to drop it on the tower. Whatever hangs over the edge falls off, so the
// blocks get narrower. A perfect drop keeps the width and, after three in a row, grows it back a little.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'

const H = 34, PERFECT = 5

export class SkyStack extends Solo {
  get hint() { return 'Tap to drop the block · line it up with the one below' }
  get countdown() { return true }

  build() {
    const f = this.field
    this.base = f.y + f.h - 90
    this.tower = [{ x: this.w / 2, w: Math.min(200, f.w * 0.55), hue: 0 }]
    this.bits = []
    this.cam = 0
    this.score = 0
    this.perfects = 0
    this.newBlock()
  }

  color(hue) { return `hsl(${(hue * 23 + 340) % 360} 80% 64%)` }

  newBlock() {
    const top = this.tower[this.tower.length - 1], f = this.field
    const from = this.tower.length % 2 ? -1 : 1
    this.moving = { x: this.w / 2 + from * (f.w / 2 + top.w / 2 - 20), w: top.w, dir: -from, hue: this.tower.length, speed: Math.min(420, 190 + this.tower.length * 7) }
  }

  y(level) { return this.base - level * H }

  touchDown() {
    if (!this.moving) return
    const m = this.moving, top = this.tower[this.tower.length - 1]
    this.moving = null
    const d = m.x - top.x
    if (Math.abs(d) >= top.w / 2 + m.w / 2 - 2) {
      // Missed it altogether.
      this.bits.push({ x: m.x, y: this.y(this.tower.length), w: m.w, vx: m.dir * 60, vy: 0, spin: 0, hue: m.hue })
      sfx('big')
      this.shake(6)
      this.after(1, () => this.finish(this.score))
      return
    }
    let block
    if (Math.abs(d) <= PERFECT) {
      this.perfects++
      const grow = this.perfects >= 3 ? Math.min(this.tower[0].w, top.w + 10) : top.w
      block = { x: top.x, w: grow, hue: m.hue, perfect: this.time }
      const p = { x: top.x, y: this.y(this.tower.length) - this.cam }
      this.say(this.perfects >= 3 ? `Perfect ×${this.perfects}` : 'Perfect!', p.x, p.y - 40, { size: 32, color: C.yellow, hold: 0.25 })
      this.confetti(p.x, p.y, [C.yellow, C.white, this.color(m.hue)], 16)
      sfx('cheer')
      buzz(22)
    } else {
      this.perfects = 0
      const left = Math.max(m.x - m.w / 2, top.x - top.w / 2), right = Math.min(m.x + m.w / 2, top.x + top.w / 2)
      block = { x: (left + right) / 2, w: right - left, hue: m.hue }
      // The part that hung over the edge drops away, spinning.
      const cut = m.w - block.w, side = Math.sign(d)
      this.bits.push({ x: block.x + side * (block.w / 2 + cut / 2), y: this.y(this.tower.length), w: cut, vx: side * 80, vy: -60, spin: side * 3, hue: m.hue })
      sfx('tap')
      buzz(12)
    }
    block.landed = this.time
    this.tower.push(block)
    this.score++
    this.bumpHud()
    this.newBlock()
  }

  tick(dt) {
    const m = this.moving, f = this.field
    if (m) {
      m.x += m.dir * m.speed * dt
      if (m.x > f.x + f.w - m.w / 2 + 30) m.dir = -1
      if (m.x < f.x + m.w / 2 - 30) m.dir = 1
    }
    for (const b of this.bits) {
      b.vy += 1500 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.rot = (b.rot ?? 0) + b.spin * dt
    }
    this.bits = this.bits.filter(b => b.y - this.cam < this.h + 100)
    // Keep the top of the tower in the upper half of the screen.
    const want = Math.min(0, this.y(this.tower.length) - this.h * 0.42)
    this.cam += (want - this.cam) * Math.min(1, dt * 5)
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#FFC98A'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  slab(ctx, x, y, w, hue, top = false, extra = 0) {
    box(ctx, x - w / 2, y - H + 5, w, H, C.ink, { r: 7 })
    box(ctx, x - w / 2, y - H, w, H - 2, this.color(hue), { stroke: C.ink, line: 3, r: 7 })
    box(ctx, x - w / 2 + 6, y - H + 4, w - 12, 5, 'rgba(255,255,255,0.45)', { r: 3 })
    if (top && w > 30) face(ctx, x, y - H / 2 + 1, 24 + extra, { blink: this.time % 3.5 > 3.38 })
  }

  draw(ctx) {
    // A sunset that turns to night as the tower grows.
    const k = Math.min(1, this.score / 60)
    const sky = ctx.createLinearGradient(0, 0, 0, this.h)
    sky.addColorStop(0, `hsl(${30 + k * 220} 70% ${70 - k * 45}%)`)
    sky.addColorStop(1, `hsl(${20 + k * 230} 85% ${78 - k * 40}%)`)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 6; i++) {
      const y = (((i * 190) - this.cam * 0.25) % (this.h + 160) + this.h + 160) % (this.h + 160) - 80
      ctx.fillStyle = `rgba(255,255,255,${0.4 - k * 0.3})`
      for (const [dx, r] of [[-36, 24], [0, 34], [38, 22]]) {
        circle(ctx, ((i * 137) % this.w) + dx, y, r)
        ctx.fill()
      }
    }
    // Far hills behind the tower, slower than it.
    for (const [far, color, rise] of [[0.45, '#B9E3A0', 120], [0.7, '#97D47E', 60]]) {
      const y0 = this.base - rise - this.cam * far
      if (y0 > this.h + 40) continue
      ctx.beginPath()
      ctx.moveTo(0, this.h)
      for (let x = 0; x <= this.w; x += 10) ctx.lineTo(x, y0 + Math.sin(x / 70 + far * 9) * 22 + Math.sin(x / 31 + far) * 8)
      ctx.lineTo(this.w, this.h)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(36,33,59,0.5)'
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(0, -this.cam)
    // The ground, a hill with the first block on it.
    ctx.fillStyle = '#6CCB5F'
    ctx.beginPath()
    ctx.ellipse(this.w / 2, this.base + 140, this.w * 0.9, 150, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    const n = this.tower.length
    this.tower.forEach((b, i) => {
      const land = b.landed ? Math.max(0, 1 - (this.time - b.landed) / 0.12) : 0
      this.slab(ctx, b.x, this.y(i) - land * 6, b.w, b.hue, i === n - 1 && !this.moving)
    })
    const m = this.moving
    if (m) this.slab(ctx, m.x, this.y(n), m.w, m.hue, true)
    for (const b of this.bits) {
      ctx.save()
      ctx.translate(b.x, b.y - H / 2)
      ctx.rotate(b.rot ?? 0)
      this.slab(ctx, 0, H / 2, b.w, b.hue)
      ctx.restore()
    }
    // The blob watches from the hill.
    const b0 = this.tower[0], look = m ? { x: m.x, y: this.y(n) } : { x: b0.x, y: this.y(n) }
    blob(ctx, Math.max(this.field.x + 20, b0.x - b0.w / 2 - 34), this.base - 18, 18, C.blue, { look, mood: this.over ? 'sad' : 'happy' })
    ctx.restore()
    this.drawHud(ctx, this.score, { title: 'FLOORS' })
  }
}
