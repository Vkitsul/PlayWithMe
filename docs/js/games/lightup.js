// Light Up: place lanterns so every open square is lit. A lantern shines along its row and column until a wall stops
// it; no lantern may shine on another. A number on a wall says how many lanterns touch it. Tap to place a lantern,
// tap again for a dot (a square you ruled out), again to clear.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'
import { Solo, shuffle, tile } from '../solo.js'

export const COLS = 7, ROWS = 8
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/** Squares lit by a lantern on i (itself included). */
export function rays(walls, i) {
  const out = [i]
  for (const [dc, dr] of DIRS) {
    let c = i % COLS + dc, r = Math.floor(i / COLS) + dr
    while (c >= 0 && r >= 0 && c < COLS && r < ROWS && !walls.has(r * COLS + c)) {
      out.push(r * COLS + c)
      c += dc
      r += dr
    }
  }
  return out
}

export const around = i => DIRS.map(([dc, dr]) => [i % COLS + dc, Math.floor(i / COLS) + dr]).filter(([c, r]) => c >= 0 && r >= 0 && c < COLS && r < ROWS).map(([c, r]) => r * COLS + c)

/** Walls, with a clue on most of them, built around a lantern layout that works. */
export function makePuzzle(random = Math.random) {
  const walls = new Set()
  for (let i = 0; i < COLS * ROWS; i++) if (random() < 0.2) walls.add(i)
  const lit = new Set(), lamps = new Set()
  for (const i of shuffle([...Array(COLS * ROWS).keys()], random)) {
    if (walls.has(i) || lit.has(i)) continue
    lamps.add(i)
    for (const j of rays(walls, i)) lit.add(j)
  }
  const clues = new Map()
  for (const w of walls) if (random() < 0.75) clues.set(w, around(w).filter(j => lamps.has(j)).length)
  return { walls, clues, lamps }
}

/** Whether `lamps` solve the puzzle: all lit, none shining on another, every clue met. */
export function solved({ walls, clues }, lamps) {
  const lit = new Set()
  for (const i of lamps) for (const j of rays(walls, i)) {
    if (j !== i && lamps.has(j)) return false
    lit.add(j)
  }
  for (let i = 0; i < COLS * ROWS; i++) if (!walls.has(i) && !lit.has(i)) return false
  for (const [w, n] of clues) if (around(w).filter(j => lamps.has(j)).length !== n) return false
  return true
}

export class LightUp extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Tap: lantern · again: dot · light every square' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 20) / COLS, (a.h - 90) / ROWS))
    this.ox = Math.round(this.w / 2 - (COLS * this.k) / 2)
    this.oy = Math.round(a.y + 10)
    this.p = makePuzzle()
    this.lamps = new Set()
    this.dots = new Set()
    this.done = false
  }

  cell(i) { return { x: this.ox + (i % COLS + 0.5) * this.k, y: this.oy + (Math.floor(i / COLS) + 0.5) * this.k } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'haunted')
    const k = this.k
    box(ctx, this.ox - 8, this.oy - 4, COLS * k + 16, ROWS * k + 16, 'rgba(10,8,30,0.45)', { r: 16 })
    box(ctx, this.ox - 8, this.oy - 8, COLS * k + 16, ROWS * k + 16, '#2B2550', { stroke: C.ink, line: 4, r: 16 })
  }

  touchDown(id, x, y) {
    if (this.done) return
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k), i = r * COLS + c
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS || this.p.walls.has(i)) return
    if (this.lamps.has(i)) {
      this.lamps.delete(i)
      this.dots.add(i)
      sfx('tick')
    } else if (this.dots.has(i)) {
      this.dots.delete(i)
      sfx('tick')
    } else {
      this.lamps.add(i)
      sfx('tap')
    }
    buzz(5)
    if (solved(this.p, this.lamps)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + (ROWS * this.k) / 2, [C.yellow, C.white, '#FFB347'], 50)
      this.say('All lit!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const t = this.time, k = this.k, { walls, clues } = this.p, lit = new Set(), clash = new Set()
    for (const i of this.lamps) for (const j of rays(walls, i)) {
      lit.add(j)
      if (j !== i && this.lamps.has(j)) clash.add(i)
    }
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = this.cell(i), x = p.x - k / 2 + 2, y = p.y - k / 2 + 2
      if (walls.has(i)) {
        tile(ctx, x, y, k - 4, k - 6, '#30285C', { r: 8, depth: 3 })
        if (clues.has(i)) {
          const n = clues.get(i), have = around(i).filter(j => this.lamps.has(j)).length
          label(ctx, `${n}`, p.x, p.y - 2, k * 0.42, { fill: have === n ? '#8BE07A' : have > n ? '#FF7A85' : C.white })
        }
        continue
      }
      box(ctx, x, y, k - 4, k - 4, lit.has(i) ? '#FFE48A' : '#8A82C6', { r: 8 })
      if (this.dots.has(i)) {
        circle(ctx, p.x, p.y, k * 0.07)
        ctx.fillStyle = lit.has(i) ? 'rgba(36,33,59,0.5)' : 'rgba(255,255,255,0.6)'
        ctx.fill()
      }
    }
    for (const i of this.lamps) {
      const p = this.cell(i), bad = clash.has(i), r = k * 0.28
      circle(ctx, p.x, p.y, r * (1.5 + Math.sin(t * 4 + i) * 0.08))
      ctx.fillStyle = bad ? 'rgba(255,90,107,0.35)' : 'rgba(255,255,255,0.45)'
      ctx.fill()
      box(ctx, p.x - r * 0.5, p.y - r * 1.25, r, r * 0.4, C.ink, { r: 2 })
      circle(ctx, p.x, p.y, r)
      ctx.fillStyle = bad ? '#FF5A6B' : '#FFB347'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, p.x - r * 0.3, p.y - r * 0.3, r * 0.25)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fill()
    }
    const open = COLS * ROWS - walls.size, dark = open - [...lit].filter(i => !walls.has(i)).length
    label(ctx, this.done ? 'All lit!' : dark ? `${dark} dark square${dark > 1 ? 's' : ''} left` : clash.size ? 'Two lanterns see each other' : 'Check the numbers', this.w / 2, this.oy + ROWS * k + 34, 17, { alpha: 0.9 })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['LAMPS', `${this.lamps.size}`] })
  }
}
