// Snake Duel: two snakes leave a trail that never goes away. Tap the left or right side of your
// half to turn that way. Hit a wall or any trail and you lose the round. First to 3.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

const WIN = 3, CELL = 12

export class SnakeDuel extends Scene {
  get hint() { return 'Tap the left or right of your half to turn · don’t crash' }

  build() {
    this.cols = Math.floor(this.W / CELL)
    this.rows = Math.floor(this.field.h / CELL)
    this.gx = this.field.x + (this.W - this.cols * CELL) / 2
    this.gy = this.field.y + (this.field.h - this.rows * CELL) / 2
    this.score = [0, 0]
    this.reset()
  }

  reset() {
    this.grid = new Int8Array(this.cols * this.rows).fill(-1)
    // Mirrored starts on different columns, so going straight never means a head-on crash.
    const x = Math.floor(this.cols * 0.3), y = this.rows - 1 - Math.floor(this.rows * 0.12)
    this.snakes = [
      { x, y, dx: 0, dy: -1, queue: [], alive: true },
      { x: this.cols - 1 - x, y: this.rows - 1 - y, dx: 0, dy: 1, queue: [], alive: true },
    ]
    for (const s of this.snakes) this.grid[s.y * this.cols + s.x] = this.snakes.indexOf(s)
    this.acc = 0
    this.steps = 0
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    ctx.fillStyle = '#1B1E3A'
    ctx.fillRect(0, 0, this.w, this.h)
    box(ctx, this.gx - 4, this.gy - 4, this.cols * CELL + 8, this.rows * CELL + 8, '#23284A', { stroke: C.ink, line: 4, r: 10 })
    ctx.fillStyle = 'rgba(255,255,255,0.07)'
    for (let r = 0; r < this.rows; r += 2) for (let c = 0; c < this.cols; c += 2) ctx.fillRect(this.gx + c * CELL + CELL / 2 - 1, this.gy + r * CELL + CELL / 2 - 1, 2, 2)
    // Turn hints in each half's bottom corners.
    for (const pl of PLAYERS) {
      for (const [lx, glyph] of [[this.W * 0.18, '↺'], [this.W * 0.82, '↻']]) {
        const p = this.sp(lx, 34, pl)
        label(ctx, glyph + '︎', p.x, p.y, 34, { fill: 'rgba(255,255,255,0.18)', outline: null, angle: this.angle(pl) })
      }
    }
  }

  draw(ctx) {
    const pad = 1.5
    for (let i = 0; i < this.grid.length; i++) {
      const pl = this.grid[i]
      if (pl < 0) continue
      box(ctx, this.gx + (i % this.cols) * CELL + pad, this.gy + Math.floor(i / this.cols) * CELL + pad, CELL - pad * 2, CELL - pad * 2, PLAYER_COLOR[pl], { r: 3 })
    }
    this.snakes.forEach((s, pl) => {
      const x = this.gx + (s.x + 0.5) * CELL, y = this.gy + (s.y + 0.5) * CELL
      disc(ctx, x, y, CELL * 0.75, PLAYER_COLOR[pl], 2.5, false)
      // Eyes look where the snake is going.
      for (const side of [-1, 1]) {
        const ex = x + s.dx * 3 - s.dy * side * 4, ey = y + s.dy * 3 + s.dx * side * 4
        disc(ctx, ex, ey, 2.8, C.white, 0, false)
        disc(ctx, ex + s.dx * 1.2, ey + s.dy * 1.2, 1.4, C.ink, 0, false)
      }
    })
    this.drawScore(ctx, this.score, this.H - 26, 24)
  }

  touchDown(id, x, y, pl) {
    const s = this.snakes[pl]
    if (!this.running || !s.alive || s.queue.length > 1) return
    // Turning is relative to the snake, and a half-turn of the board keeps left and right the same.
    s.queue.push(this.lp(x, y, pl).x < this.W / 2 ? 'left' : 'right')
  }

  tick(dt) {
    if (!this.running) return
    const step = Math.max(0.05, 0.085 - this.steps * 0.0002)
    this.acc += dt
    while (this.acc >= step && this.running) {
      this.acc -= step
      this.advance()
    }
  }

  advance() {
    this.steps++
    const next = this.snakes.map(s => {
      const turn = s.queue.shift()
      if (turn === 'left') [s.dx, s.dy] = [s.dy, -s.dx]
      if (turn === 'right') [s.dx, s.dy] = [-s.dy, s.dx]
      return { x: s.x + s.dx, y: s.y + s.dy }
    })
    const crashed = next.map(n => n.x < 0 || n.y < 0 || n.x >= this.cols || n.y >= this.rows || this.grid[n.y * this.cols + n.x] !== -1)
    if (next[0].x === next[1].x && next[0].y === next[1].y) crashed[0] = crashed[1] = true
    this.snakes.forEach((s, pl) => {
      if (crashed[pl]) return
      Object.assign(s, next[pl])
      this.grid[s.y * this.cols + s.x] = pl
    })
    if (crashed.some(Boolean)) this.endRound(crashed)
  }

  endRound(crashed) {
    this.running = false
    crashed.forEach((c, pl) => {
      if (!c) return
      const s = this.snakes[pl]
      s.alive = false
      this.confetti(this.gx + (s.x + 0.5) * CELL, this.gy + (s.y + 0.5) * CELL, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
    })
    buzz(50)
    if (crashed[0] && crashed[1]) this.pop('Both crashed!', { size: 34 })
    else {
      const winner = crashed[0] ? 1 : 0
      this.score[winner]++
      this.pop('You win the round!', { players: [winner], size: 30, color: C.yellow })
      this.pop('Crash!', { players: [other(winner)], size: 40 })
      if (this.score[winner] >= WIN) return this.finish(winner)
    }
    this.after(1.6, () => {
      this.reset()
      this.pop('Ready…', { size: 36, hold: 0.5 })
      this.after(1.1, () => (this.running = true))
    })
  }
}
