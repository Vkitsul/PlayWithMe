// Slalom: race down the snow. Hold the left or right side of the screen to carve that way and pass between the
// flags of every gate. Each gate scores; miss three and the run is over. The hill gets faster as you go.

import { buzz, sfx } from '../engine.js'
import { C, blob, circle, disc, label, seg } from '../draw.js'
import { Solo } from '../solo.js'

const R = 16, TURN = 900, MAX = 330, MISSES = 3, FLAGS = ['#FF6B4A', '#3FA9F5']

export class Slalom extends Solo {
  get countdown() { return true }
  get hint() { return 'Hold left or right to steer · ski between the flags' }

  build() {
    const a = this.area
    this.me = { x: this.w / 2, y: a.y + a.h * 0.28, vx: 0 }
    this.gates = []
    this.trees = []
    this.trail = []
    this.points = 0
    this.missed = 0
    this.held = new Map()
    for (let y = a.y + a.h * 0.75; y < this.h + 400; y += this.spacing) this.addGate(y)
  }

  get speed() { return this.t0 === undefined || this.dead ? 0 : Math.min(420, 190 + this.points * 7) }
  get spacing() { return 230 }

  addGate(y) {
    const f = this.field, gap = Math.max(90, 150 - this.gates.length * 2.5), last = this.gates[this.gates.length - 1]
    const lo = f.x + gap / 2 + 20, hi = f.x + f.w - gap / 2 - 20
    const x = last ? Math.max(lo, Math.min(hi, last.x + (Math.random() - 0.5) * f.w * 0.7)) : this.w / 2
    this.gates.push({ x, y, gap, color: FLAGS[this.gates.length % 2], done: false })
    for (const side of [-1, 1]) if (Math.random() < 0.6) {
      const tx = side < 0 ? f.x + Math.random() * 30 : f.x + f.w - Math.random() * 30
      if (Math.abs(tx - x) > gap) this.trees.push({ x: tx, y: y + 100 })
    }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'snow') }

  touchDown(id, x) { this.held.set(id, x < this.w / 2 ? -1 : 1) }
  touchMove(id, x) { if (this.held.has(id)) this.held.set(id, x < this.w / 2 ? -1 : 1) }
  touchUp(id) { this.held.delete(id) }

  tick(dt) {
    const m = this.me, v = this.speed
    if (this.dead || !v) return
    const dir = [...this.held.values()].reduce((s, d) => s + d, 0)
    // Carving: push toward the held side, drift back to straight when nothing is held.
    m.vx = dir ? Math.max(-MAX, Math.min(MAX, m.vx + Math.sign(dir) * TURN * dt)) : m.vx * Math.exp(-3 * dt)
    m.x = Math.max(this.field.x + R, Math.min(this.field.x + this.field.w - R, m.x + m.vx * dt))
    this.trail.push({ x: m.x, y: m.y })
    if (this.trail.length > 40) this.trail.shift()
    for (const p of this.trail) p.y -= v * dt
    for (const t of this.trees) t.y -= v * dt
    for (const g of this.gates) {
      g.y -= v * dt
      if (g.done || g.y > m.y) continue
      g.done = true
      if (Math.abs(m.x - g.x) < g.gap / 2) {
        this.points++
        this.bumpHud()
        sfx('pop')
        buzz(6)
        this.confetti(g.x, g.y, [g.color, C.white], 8)
        continue
      }
      g.miss = true
      this.missed++
      sfx('splat')
      buzz(30)
      this.shake(5)
      this.say(this.missed >= MISSES ? 'Wipeout!' : 'Missed!', this.w / 2, this.h * 0.5, { size: 34, color: '#FF7A85', hold: 0.3 })
      if (this.missed >= MISSES) {
        this.dead = true
        this.puff(m.x, m.y, '#FFFFFF', 16, 8)
        this.after(1.4, () => this.finish(this.points))
      }
    }
    this.gates = this.gates.filter(g => g.y > -60)
    this.trees = this.trees.filter(t => t.y > -80)
    while (this.gates[this.gates.length - 1].y < this.h + 200) this.addGate(this.gates[this.gates.length - 1].y + this.spacing)
  }

  draw(ctx) {
    const m = this.me
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(120,150,200,0.35)'
    ctx.beginPath()
    this.trail.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.stroke()
    for (const t of this.trees) {
      seg(ctx, t.x, t.y + 14, t.x, t.y, C.ink, 11)
      seg(ctx, t.x, t.y + 13, t.x, t.y, '#A8703F', 5)
      // Three tiers of branches, each with snow on its tip.
      for (const [y, w, tall] of [[6, 25, 26], [-11, 20, 23], [-27, 15, 22]]) for (const [fill, k] of [['#3E8F6B', 1], [C.white, 0.42]]) {
        ctx.beginPath()
        ctx.moveTo(t.x, t.y + y - tall)
        ctx.lineTo(t.x + w * k, t.y + y - tall * (1 - k))
        ctx.lineTo(t.x - w * k, t.y + y - tall * (1 - k))
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        if (k === 1) ctx.stroke()
        ctx.fillStyle = fill
        ctx.fill()
      }
    }
    for (const g of this.gates) for (const s of [-1, 1]) {
      const x = g.x + (s * g.gap) / 2
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.beginPath()
      ctx.moveTo(x, g.y + 10)
      ctx.lineTo(x, g.y - 30)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x, g.y - 30)
      ctx.lineTo(x - s * 18, g.y - 23)
      ctx.lineTo(x, g.y - 16)
      ctx.closePath()
      ctx.fillStyle = g.miss ? '#9A9AA8' : g.color
      ctx.fill()
      ctx.stroke()
      circle(ctx, x, g.y + 10, 4)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    if (!this.dead) {
      // Skis and poles, turned the way it carves.
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(-m.vx / 420)
      for (const x of [-8, 8]) for (const [w, col] of [[9, C.ink], [4, '#FFC93D']]) seg(ctx, x, -14, x, 32, col, w)
      for (const x of [-1, 1]) {
        seg(ctx, x * 18, 2, x * 27, -20, C.ink, 4)
        disc(ctx, x * 27, -20, 4, '#FF6B4A', 2.5, false)
      }
      ctx.restore()
    }
    if (!this.dead) blob(ctx, m.x, m.y, R, '#4FB4FF', { angle: -m.vx / 900, look: { x: m.x + m.vx * 0.3, y: m.y + 60 } })
    for (let k = 0; k < MISSES; k++) label(ctx, '✕', this.field.x + this.field.w - 70 + k * 24, this.field.y + 80, 20, { fill: k < this.missed ? '#E8303F' : 'rgba(36,33,59,0.25)', outline: null })
    this.drawHud(ctx, this.points, { title: 'GATES' })
  }
}
