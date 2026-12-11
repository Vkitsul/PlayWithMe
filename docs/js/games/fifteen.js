// Fifteen, the classic sliding puzzle: tap a tile in line with the gap to slide it (and any between) across.
// Put 1 to 15 back in order, as fast as you can.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, tile, face } from '../solo.js'

const N = 4, GAP = N * N - 1
const ROW_COLORS = ['#FF5A6B', '#FFC93D', '#6CCB5F', '#4FB4FF']

export class Fifteen extends Solo {
  get hint() { return 'Tap a tile next to the gap to slide it · 1 to 15 in order' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min(a.w - 40, a.h - 80) / N)
    this.bx = Math.round(this.w / 2 - (this.cell * N) / 2)
    this.by = Math.round(a.y + (a.h - this.cell * N) / 2 - 20)
    // A scramble made of real slides, so it can always be solved.
    const b = [...Array(N * N).keys()]
    let gap = GAP, was = -1
    for (let k = 0; k < 220; k++) {
      const next = this.around(gap).filter(i => i !== was)
      const to = next[Math.floor(Math.random() * next.length)]
      ;[b[gap], b[to]] = [b[to], b[gap]]
      was = gap
      gap = to
    }
    this.board = b
    this.show = b.map((_, v) => this.slot(b.indexOf(v)))
    this.moves = 0
  }

  around(i) {
    const x = i % N, y = Math.floor(i / N)
    return [x > 0 && i - 1, x < N - 1 && i + 1, y > 0 && i - N, y < N - 1 && i + N].filter(v => v !== false)
  }

  slot(i) { return { x: this.bx + (i % N + 0.5) * this.cell, y: this.by + (Math.floor(i / N) + 0.5) * this.cell } }

  touchDown(id, x, y) {
    const cx = Math.floor((x - this.bx) / this.cell), cy = Math.floor((y - this.by) / this.cell)
    if (cx < 0 || cy < 0 || cx >= N || cy >= N) return
    const i = cy * N + cx, b = this.board, gap = b.indexOf(GAP)
    if (i === gap) return
    const row = Math.floor(i / N) === Math.floor(gap / N), col = i % N === gap % N
    if (!row && !col) return buzz(4)
    const step = row ? Math.sign(i - gap) : Math.sign(i - gap) * N
    for (let k = gap; k !== i; k += step) b[k] = b[k + step]
    b[i] = GAP
    this.moves++
    sfx('tick')
    buzz(8)
    if (b.every((v, k) => v === k)) {
      this.live = false
      this.stopped = this.time
      this.solvedAt = this.time
      this.confetti(this.w / 2, this.by + (this.cell * N) / 2, [C.yellow, C.white, C.blue, C.red], 44)
      this.say('In order!', this.w / 2, this.by + this.cell * N + 40, { size: 40, color: C.yellow, hold: 0.6 })
      sfx('cheer')
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'room', 'tables')
    const s = this.cell * N
    box(ctx, this.bx - 14, this.by - 6, s + 28, s + 28, 'rgba(10,6,40,0.45)', { r: 22 })
    box(ctx, this.bx - 14, this.by - 14, s + 28, s + 28, '#8A5CC9', { stroke: C.ink, line: 5, r: 22 })
    box(ctx, this.bx - 4, this.by - 4, s + 8, s + 8, '#4A3486', { stroke: C.ink, line: 3, r: 12 })
  }

  draw(ctx) {
    const c = this.cell, done = this.solvedAt !== undefined
    this.board.forEach((v, i) => {
      if (v === GAP && !done) return
      const want = this.slot(i), s = this.show[v]
      s.x += (want.x - s.x) * 0.45
      s.y += (want.y - s.y) * 0.45
      const right = v === i, hop = done ? Math.abs(Math.sin(this.time * 7 + v * 0.4)) * 8 : 0
      if (v === GAP) return
      tile(ctx, s.x - c / 2 + 4, s.y - c / 2 + 3 - hop, c - 8, c - 10, ROW_COLORS[Math.floor(v / N)], { r: 14, depth: 6 })
      label(ctx, String(v + 1), s.x, s.y - 2 - hop - (right ? 4 : 0), c * 0.38)
      if (right) face(ctx, s.x, s.y + c * 0.22 - hop, c * 0.32, { blink: (this.time + v) % 4.5 > 4.35 })
    })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['MOVES', String(this.moves)] })
  }
}
