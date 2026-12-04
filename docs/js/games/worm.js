// Hungry Snake: swipe to turn. Apples make the snake longer and a little faster; a golden apple is worth five but
// does not wait. Running into a fence or into itself ends the run.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'

const COLS = 13
const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }

export class HungrySnake extends Solo {
  get hint() { return 'Swipe to turn · eat the apples · mind your tail' }
  get countdown() { return true }

  build() {
    const a = this.area
    this.cell = Math.floor((a.w - 16) / COLS)
    this.rows = Math.min(19, Math.floor((a.h - 16) / this.cell))
    this.gx = Math.round(this.w / 2 - (COLS * this.cell) / 2)
    this.gy = Math.round(a.y + (a.h - this.rows * this.cell) / 2)
    const mid = Math.floor(this.rows / 2)
    this.body = [[6, mid + 2], [6, mid + 3], [6, mid + 4]]
    this.dir = 'U'
    this.queue = []
    this.step = 0
    this.score = 0
    this.eaten = 0
    this.apple = this.free()
    this.gold = null
  }

  get rate() { return Math.min(11, 5.5 + this.eaten * 0.18) }

  free() {
    for (;;) {
      const p = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * this.rows)]
      if (!this.body.some(b => b[0] === p[0] && b[1] === p[1]) && !(this.apple && this.apple[0] === p[0] && this.apple[1] === p[1])) return p
    }
  }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchMove(id, x, y) {
    const s = this.swipe
    if (s?.id !== id) return
    const dx = x - s.x, dy = y - s.y
    if (Math.hypot(dx, dy) < 22) return
    this.swipe = { id, x, y }
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'
    const last = this.queue[this.queue.length - 1] ?? this.dir
    const back = { L: 'R', R: 'L', U: 'D', D: 'U' }[last]
    if (d !== last && d !== back && this.queue.length < 2) this.queue.push(d)
  }

  touchUp(id) { if (this.swipe?.id === id) this.swipe = null }

  tick(dt) {
    if (this.gold && this.time > this.gold.until) this.gold = null
    this.step += dt * this.rate
    if (this.step < 1) return
    this.step -= 1
    if (this.queue.length) this.dir = this.queue.shift()
    const [dx, dy] = DIRS[this.dir], head = this.body[0], next = [head[0] + dx, head[1] + dy]
    const grow = (this.apple[0] === next[0] && this.apple[1] === next[1]) || (this.gold && this.gold.p[0] === next[0] && this.gold.p[1] === next[1])
    const body = grow ? this.body : this.body.slice(0, -1)
    if (next[0] < 0 || next[1] < 0 || next[0] >= COLS || next[1] >= this.rows || body.some(b => b[0] === next[0] && b[1] === next[1])) {
      this.crashed = this.time
      sfx('boom')
      buzz(40)
      this.shake(8)
      const p = this.spot(head)
      this.puff(p.x, p.y, '#FFF6E4', 12, 6)
      return this.finish(this.score)
    }
    this.prev = this.body.map(b => [...b])
    this.body = [next, ...body]
    if (!grow) return
    const p = this.spot(next)
    this.munch = this.time
    if (this.gold && this.gold.p[0] === next[0] && this.gold.p[1] === next[1]) {
      this.score += 5
      this.gold = null
      this.confetti(p.x, p.y, [C.yellow, C.white], 20)
      this.say('+5', p.x, p.y - 20, { size: 32, color: C.yellow, hold: 0.2 })
      sfx('cheer')
    } else {
      this.score++
      this.eaten++
      this.apple = this.free()
      this.puff(p.x, p.y, '#FF8A8A', 7, 4)
      sfx('pop')
      if (!this.gold && this.eaten % 5 === 0) this.gold = { p: this.free(), until: this.time + 5 }
    }
    this.bumpHud()
    buzz(10)
  }

  spot([c, r]) { return { x: this.gx + (c + 0.5) * this.cell, y: this.gy + (r + 0.5) * this.cell } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'meadow')
    const W = COLS * this.cell, H = this.rows * this.cell
    box(ctx, this.gx - 10, this.gy - 4, W + 20, H + 20, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, this.gx - 10, this.gy - 10, W + 20, H + 20, '#D9A55B', { stroke: C.ink, line: 4, r: 16 })
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < COLS; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#7CC65C' : '#8BD36A'
      ctx.fillRect(this.gx + c * this.cell, this.gy + r * this.cell, this.cell, this.cell)
    }
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.strokeRect(this.gx, this.gy, W, H)
  }

  drawApple(ctx, p, gold, s = 1) {
    const r = this.cell * 0.36 * s
    circle(ctx, p.x, p.y + 1, r)
    ctx.fillStyle = gold ? C.yellow : '#E8303F'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(p.x + r * 0.4, p.y - r * 0.9, r * 0.4, r * 0.2, -0.5, 0, Math.PI * 2)
    ctx.fillStyle = '#5DBB63'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.ellipse(p.x - r * 0.35, p.y - r * 0.25, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2)
    ctx.fill()
  }

  draw(ctx) {
    const bob = 1 + Math.sin(this.time * 6) * 0.06
    this.drawApple(ctx, this.spot(this.apple), false, bob)
    if (this.gold) {
      const left = this.gold.until - this.time
      if (left > 1.5 || Math.sin(this.time * 20) > 0) this.drawApple(ctx, this.spot(this.gold.p), true, bob * 1.1)
    }
    // The body slides smoothly between cells.
    const k = this.crashed ? 1 : Math.min(1, this.step), prev = this.prev ?? this.body
    const pts = this.body.map((b, i) => {
      const a = this.spot(prev[i] ?? prev[prev.length - 1] ?? b), z = this.spot(b)
      return { x: a.x + (z.x - a.x) * k, y: a.y + (z.y - a.y) * k }
    })
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const [w, color] of [[this.cell * 0.78 + 6, C.ink], [this.cell * 0.78, '#3FA35A'], [this.cell * 0.28, '#6CCB5F']]) {
      ctx.beginPath()
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.lineWidth = w
      ctx.strokeStyle = color
      ctx.stroke()
    }
    const h = pts[0], [dx, dy] = DIRS[this.dir], r = this.cell * 0.5
    circle(ctx, h.x, h.y, r)
    ctx.fillStyle = '#3FA35A'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    const open = this.munch && this.time - this.munch < 0.15
    face(ctx, h.x + dx * r * 0.25, h.y + dy * r * 0.25, r * 1.3, { mood: this.crashed ? 'sad' : open ? 'wow' : 'happy', blink: this.time % 3.2 > 3.1 })
    this.drawHud(ctx, this.score)
  }
}
