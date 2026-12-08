// Marble Tilt, the old wooden labyrinth toy: hold a finger down and slide it to tilt the board; the marble rolls that
// way. Steer it to the star without dropping it down a hole. Each board is bigger; three marbles.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'
import { maze, distances } from '../rules/maze.js'
import { clampSpeed } from '../physics.js'

const LIVES = 3, TILT = 1300, REACH = 70, TOP = 520

export class MarbleTilt extends Solo {
  get hint() { return 'Hold and slide to tilt the board · reach the star, miss the holes' }

  build() {
    this.score = 0
    this.lives = LIVES
    this.level = 0
    this.tilt = { x: 0, y: 0 }
    this.next()
  }

  next() {
    const a = this.area, cols = Math.min(4 + this.level, 8), rows = Math.min(Math.round(cols * 1.45), 12)
    Object.assign(this, { cols, rows })
    this.cell = Math.floor(Math.min((a.w - 24) / cols, (a.h - 40) / rows))
    this.mx = Math.round(this.w / 2 - (cols * this.cell) / 2)
    this.my = Math.round(a.y + (a.h - rows * this.cell) / 2)
    this.open = maze(cols, rows)
    this.goal = cols * rows - 1
    this.wallW = Math.max(4, this.cell * 0.12)
    this.r = this.cell * 0.2
    this.holes = this.dig()
    this.world.segs = []
    this.world.bodies = []
    const s = (ax, ay, bx, by) => this.world.seg(this.mx + ax * this.cell, this.my + ay * this.cell, this.mx + bx * this.cell, this.my + by * this.cell)
    this.walls = []
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols, r = Math.floor(i / cols)
      if (c < cols - 1 && !this.open[i].has(i + 1)) this.walls.push([c + 1, r, c + 1, r + 1])
      if (r < rows - 1 && !this.open[i].has(i + cols)) this.walls.push([c, r + 1, c + 1, r + 1])
    }
    this.walls.push([0, 0, cols, 0], [cols, 0, cols, rows], [cols, rows, 0, rows], [0, rows, 0, 0])
    for (const w of this.walls) s(...w)
    this.ball = this.world.body({ r: this.r + this.wallW / 2, m: 1, e: 0.35, damping: 0.5 })
    this.reset()
    this.levelAt = this.time
    this.paintBackground()
  }

  /** Holes in the dead ends off the way to the star, and against one wall of long straight stretches on it. */
  dig() {
    const { cols, rows, open, goal } = this, from = distances(open, 0), back = distances(open, goal), best = from[goal]
    const onWay = i => from[i] + back[i] === best
    const holes = []
    for (let i = 1; i < cols * rows - 1; i++) {
      const c = i % cols, r = Math.floor(i / cols), mid = { x: (c + 0.5) * this.cell, y: (r + 0.5) * this.cell }
      if (!onWay(i) && open[i].size === 1 && from[i] > 2) holes.push(mid)
      else if (onWay(i) && from[i] > 1 && back[i] > 1 && (i * 7) % 3 === 0) {
        const n = [...open[i]]
        const across = n.every(j => Math.abs(j - i) === 1), down = n.every(j => Math.abs(j - i) === cols)
        // A straight stretch: the hole sits against one of the two walls along it.
        if (across) holes.push({ x: mid.x, y: mid.y + (i % 2 ? 1 : -1) * this.cell * 0.3 })
        else if (down) holes.push({ x: mid.x + (i % 2 ? 1 : -1) * this.cell * 0.3, y: mid.y })
      }
    }
    return holes.map(h => ({ x: this.mx + h.x, y: this.my + h.y }))
  }

  reset() {
    Object.assign(this.ball, { x: this.mx + this.cell / 2, y: this.my + this.cell / 2, vx: 0, vy: 0 })
    this.falling = null
  }

  touchDown(id, x, y) {
    if (this.finger) return
    this.finger = { id, ox: x, oy: y }
  }

  touchMove(id, x, y) {
    const f = this.finger
    if (f?.id !== id) return
    const dx = x - f.ox, dy = y - f.oy, l = Math.hypot(dx, dy)
    // The start point trails a finger that goes far, so turning back answers at once.
    if (l > REACH) {
      f.ox = x - (dx / l) * REACH
      f.oy = y - (dy / l) * REACH
    }
    this.tilt = { x: (x - f.ox) / REACH, y: (y - f.oy) / REACH }
  }

  touchUp(id) {
    if (this.finger?.id !== id) return
    this.finger = null
    this.tilt = { x: 0, y: 0 }
  }

  tick(dt) {
    const b = this.ball
    if (this.falling) return
    b.vx += this.tilt.x * TILT * dt
    b.vy += this.tilt.y * TILT * dt
    clampSpeed(b, TOP)
    for (const h of this.holes) if (Math.hypot(b.x - h.x, b.y - h.y) < this.r * 0.95) return this.drop(h)
    const g = { x: this.mx + (this.goal % this.cols + 0.5) * this.cell, y: this.my + (Math.floor(this.goal / this.cols) + 0.5) * this.cell }
    if (Math.hypot(b.x - g.x, b.y - g.y) < this.cell * 0.3) this.win(g)
  }

  drop(h) {
    this.falling = { h, t: this.time }
    Object.assign(this.ball, { vx: 0, vy: 0 })
    this.lives--
    sfx('splat')
    buzz(40)
    this.shake(3)
    if (!this.lives) {
      this.say('Out of marbles', this.w / 2, this.h / 2, { size: 34, hold: 0.6 })
      return this.after(1.4, () => this.finish(this.score))
    }
    this.say('Plop!', h.x, h.y - 30, { size: 30, color: C.red, hold: 0.2 })
    this.after(0.8, () => this.reset())
  }

  win(g) {
    this.falling = { h: g, t: this.time, won: true }
    Object.assign(this.ball, { vx: 0, vy: 0 })
    const secs = this.time - this.levelAt, bonus = Math.max(0, Math.round(100 - secs * 4))
    this.score += 100 + bonus
    this.bumpHud()
    this.confetti(g.x, g.y, [C.yellow, C.white, '#C9D2DC'], 36)
    this.say(bonus ? `Star! +${100 + bonus}` : 'Star! +100', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.4 })
    sfx('cheer')
    buzz(25)
    this.after(1.1, () => {
      this.level++
      this.next()
    })
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'garden')
    const { cols, rows, cell, mx, my } = this, W = cols * cell, H = rows * cell
    box(ctx, mx - 16, my - 8, W + 32, H + 32, 'rgba(60,30,10,0.35)', { r: 18 })
    box(ctx, mx - 16, my - 16, W + 32, H + 32, '#A86A3C', { stroke: C.ink, line: 5, r: 18 })
    box(ctx, mx - 4, my - 4, W + 8, H + 8, '#F0D3A0', { r: 6 })
    // Wood grain.
    for (let k = 0; k < rows * 3; k++) {
      ctx.beginPath()
      const y = my + (k + 0.5) * (H / (rows * 3))
      ctx.moveTo(mx, y)
      ctx.bezierCurveTo(mx + W * 0.3, y + 4, mx + W * 0.6, y - 4, mx + W, y + 2)
      ctx.lineWidth = 1.5
      ctx.strokeStyle = 'rgba(160,100,50,0.25)'
      ctx.stroke()
    }
    for (const h of this.holes) {
      circle(ctx, h.x, h.y, this.r * 1.25)
      ctx.fillStyle = '#5B3A22'
      ctx.fill()
      circle(ctx, h.x, h.y + 2, this.r * 1.05)
      ctx.fillStyle = '#1E1420'
      ctx.fill()
    }
    const g = { x: mx + (this.goal % cols + 0.5) * cell, y: my + (Math.floor(this.goal / cols) + 0.5) * cell }
    circle(ctx, g.x, g.y, cell * 0.36)
    ctx.fillStyle = '#FFE9A8'
    ctx.fill()
    circle(ctx, mx + cell / 2, my + cell / 2, cell * 0.3)
    ctx.fillStyle = 'rgba(79,180,255,0.3)'
    ctx.fill()
    ctx.lineCap = 'round'
    for (const [lw, color] of [[this.wallW + 4, C.ink], [this.wallW, '#8A5530']]) {
      ctx.beginPath()
      for (const [ax, ay, bx, by] of this.walls) {
        ctx.moveTo(mx + ax * cell, my + ay * cell)
        ctx.lineTo(mx + bx * cell, my + by * cell)
      }
      ctx.lineWidth = lw
      ctx.strokeStyle = color
      ctx.stroke()
    }
  }

  draw(ctx) {
    const t = this.time, b = this.ball, g = { x: this.mx + (this.goal % this.cols + 0.5) * this.cell, y: this.my + (Math.floor(this.goal / this.cols) + 0.5) * this.cell }
    // The star turns slowly.
    ctx.beginPath()
    for (let p = 0; p < 10; p++) {
      const a = t + (p * Math.PI) / 5, r = (p % 2 ? 0.13 : 0.3) * this.cell
      ctx.lineTo(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    let x = b.x, y = b.y, k = 1
    if (this.falling) {
      const f = Math.min(1, (t - this.falling.t) / 0.35)
      x += (this.falling.h.x - x) * f
      y += (this.falling.h.y - y) * f
      k = this.falling.won ? 1 + Math.sin(f * Math.PI) * 0.3 : 1 - f * 0.7
    }
    if (!this.falling || this.falling.won || k > 0.35) {
      const r = this.r * k
      circle(ctx, x + 2, y + 4, r)
      ctx.fillStyle = 'rgba(60,30,10,0.35)'
      ctx.fill()
      const grad = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r)
      grad.addColorStop(0, '#FFFFFF')
      grad.addColorStop(0.45, '#C9D2DC')
      grad.addColorStop(1, '#7E8A99')
      circle(ctx, x, y, r)
      ctx.fillStyle = grad
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (r > 7) face(ctx, x, y + r * 0.1, r * 0.9, { mood: this.falling && !this.falling.won ? 'wow' : 'happy', blink: t % 3.4 > 3.28 })
    }
    // Which way the board leans.
    const tl = Math.hypot(this.tilt.x, this.tilt.y)
    if (tl > 0.05 && this.finger) {
      const f = this.finger
      circle(ctx, f.ox, f.oy, REACH)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(36,33,59,0.35)'
      ctx.lineWidth = 3
      ctx.stroke()
      circle(ctx, f.ox + this.tilt.x * REACH, f.oy + this.tilt.y * REACH, 16)
      ctx.fillStyle = 'rgba(79,180,255,0.7)'
      ctx.fill()
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawHud(ctx, this.score, { extra: ['MARBLES', '●'.repeat(Math.max(0, this.lives))] })
  }
}
