// Maze Run: swipe to send the blob along the hedges; it runs until the next fork. Reach the star, and the next
// maze is a little bigger. Every star gives back some time; the run ends when the clock does.

import { buzz, sfx } from '../engine.js'
import { C, box, blob, circle } from '../draw.js'
import { Solo } from '../solo.js'
import { maze } from '../rules/maze.js'

const TIME = 45, BONUS = 6, SPEED = 11

export class MazeRun extends Solo {
  get hint() { return 'Swipe to run · the blob stops at every fork · reach the star' }
  get countdown() { return true }

  build() {
    this.score = 0
    this.left = TIME
    this.level = 0
    this.next()
  }

  next() {
    const a = this.area
    const cols = Math.min(5 + this.level, 11), rows = Math.min(Math.round(cols * 1.35), 15)
    this.cols = cols
    this.rows = rows
    this.cell = Math.floor(Math.min((a.w - 16) / cols, (a.h - 16) / rows))
    this.mx = Math.round(this.w / 2 - (cols * this.cell) / 2)
    this.my = Math.round(a.y + (a.h - rows * this.cell) / 2)
    this.open = maze(cols, rows)
    this.at = 0
    this.pos = this.center(0)
    this.goal = cols * rows - 1
    this.dir = null
    this.trail = [0]
    this.grow = this.time
    this.paintBackground()
  }

  center(i) { return { x: this.mx + (i % this.cols + 0.5) * this.cell, y: this.my + (Math.floor(i / this.cols) + 0.5) * this.cell } }

  step(i, d) {
    const n = { L: i - 1, R: i + 1, U: i - this.cols, D: i + this.cols }[d]
    return this.open[i].has(n) ? n : null
  }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchMove(id, x, y) {
    const s = this.swipe
    if (s?.id !== id) return
    const dx = x - s.x, dy = y - s.y
    if (Math.hypot(dx, dy) < 18) return
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'
    this.swipe = { id, x, y }
    if (this.step(this.at, d) !== null) {
      this.dir = d
      this.target = this.step(this.at, d)
      sfx('tick')
    } else if (!this.dir) buzz(4)
    else this.queued = d
  }

  touchUp(id) { if (this.swipe?.id === id) this.swipe = null }

  tick(dt) {
    this.left -= dt
    if (this.left <= 0) {
      this.left = 0
      return this.finish(this.score)
    }
    if (!this.dir) return
    const want = this.center(this.target), here = this.center(this.at)
    const k = Math.min(1, (Math.hypot(this.pos.x - here.x, this.pos.y - here.y) + SPEED * this.cell * dt) / this.cell)
    this.pos = { x: here.x + (want.x - here.x) * k, y: here.y + (want.y - here.y) * k }
    if (k < 1) return
    this.at = this.target
    if (this.trail[this.trail.length - 2] === this.at) this.trail.pop()
    else this.trail.push(this.at)
    if (this.at === this.goal) return this.reached()
    // Keep running down a corridor; stop where the way splits or ends, unless a turn was asked for.
    const ways = [...this.open[this.at]].length
    const turn = this.queued && this.step(this.at, this.queued) !== null ? this.queued : null
    if (turn) {
      this.dir = turn
      this.queued = null
    } else if (ways !== 2) {
      this.dir = null
      return
    } else if (this.step(this.at, this.dir) === null) {
      // Round the bend.
      const back = { L: 'R', R: 'L', U: 'D', D: 'U' }[this.dir]
      this.dir = ['L', 'R', 'U', 'D'].find(d => d !== back && this.step(this.at, d) !== null)
    }
    this.target = this.step(this.at, this.dir)
  }

  reached() {
    const p = this.center(this.goal)
    this.score++
    this.left += BONUS
    this.level++
    this.bumpHud()
    this.confetti(p.x, p.y, [C.yellow, C.white, C.blue], 30)
    this.say(`+${BONUS}s`, p.x, p.y - 30, { size: 34, color: C.yellow, hold: 0.3 })
    sfx('cheer')
    buzz(25)
    this.dir = null
    this.live = false
    this.after(0.5, () => {
      this.next()
      this.live = true
    })
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'meadow')
    const { cols, rows, cell, mx, my } = this, W = cols * cell, H = rows * cell
    box(ctx, mx - 10, my - 4, W + 20, H + 20, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, mx - 10, my - 10, W + 20, H + 20, '#E9C98F', { stroke: C.ink, line: 4, r: 16 })
    // Hedges: every closed side of every cell, drawn as fat green rounded walls.
    const hedge = Math.max(5, cell * 0.32)
    ctx.lineCap = 'round'
    for (const [width, color] of [[hedge + 6, C.ink], [hedge, '#3FA35A'], [hedge * 0.4, '#6CCB5F']]) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.beginPath()
      for (let i = 0; i < cols * rows; i++) {
        const x = mx + (i % cols) * cell, y = my + Math.floor(i / cols) * cell
        if (!this.open[i].has(i + 1) || i % cols === cols - 1) {
          ctx.moveTo(x + cell, y)
          ctx.lineTo(x + cell, y + cell)
        }
        if (!this.open[i].has(i + cols)) {
          ctx.moveTo(x, y + cell)
          ctx.lineTo(x + cell, y + cell)
        }
        if (i % cols === 0) {
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + cell)
        }
        if (i < cols) {
          ctx.moveTo(x, y)
          ctx.lineTo(x + cell, y)
        }
      }
      ctx.stroke()
    }
  }

  draw(ctx) {
    const r = this.cell * 0.3
    // Footprints along the way taken.
    ctx.fillStyle = 'rgba(160,110,50,0.45)'
    for (const i of this.trail) {
      const p = this.center(i)
      circle(ctx, p.x, p.y, r * 0.3)
      ctx.fill()
    }
    const g = this.center(this.goal), spin = this.time * 2
    ctx.save()
    ctx.translate(g.x, g.y + Math.sin(this.time * 4) * 2)
    ctx.rotate(Math.sin(spin) * 0.2)
    ctx.beginPath()
    for (let i = 0; i < 10; i++) ctx.lineTo(Math.cos((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.55 : 1.25), Math.sin((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.55 : 1.25))
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
    const grow = Math.min(1, (this.time - this.grow) / 0.3)
    const p = this.pos
    const bounce = this.dir ? Math.abs(Math.sin(this.time * 18)) * 2 : 0
    blob(ctx, p.x, p.y - bounce, r * 1.1 * grow, C.blue, { look: g, blink: (this.time % 3.3) > 3.2 })
    const late = this.left < 10
    this.drawHud(ctx, this.score, { title: 'MAZES', extra: ['TIME', `${Math.ceil(this.left)}s`] })
    if (late) {
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(this.time * 10)
      box(ctx, 0, 0, this.w, this.h, null, { stroke: C.red, line: 14 })
      ctx.globalAlpha = 1
    }
  }
}
