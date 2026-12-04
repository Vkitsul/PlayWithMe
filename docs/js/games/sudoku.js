// Sudoku: fill the grid so every row, column and 3 by 3 box has 1 to 9 once. Tap a square, then a number.
// Each puzzle has one answer; three wrong numbers end the run.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

const MISTAKES = 3, GIVEN = 34

const peers = Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9), c = i % 9, b = Math.floor(r / 3) * 27 + Math.floor(c / 3) * 3, out = new Set()
  for (let k = 0; k < 9; k++) {
    out.add(r * 9 + k)
    out.add(k * 9 + c)
    out.add(b + Math.floor(k / 3) * 9 + (k % 3))
  }
  out.delete(i)
  return [...out]
})

/** Counts solutions of `g` (0 for empty), stopping at `limit`; fills `g` with the first one found when asked. */
export function solve(g, limit = 2, keep = false, random = null) {
  const grid = [...g]
  let found = 0, first = null
  const go = () => {
    let best = -1, options = null
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue
      const used = new Set(peers[i].map(p => grid[p]))
      const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !used.has(n))
      if (!o.length) return
      if (!options || o.length < options.length) {
        best = i
        options = o
        if (o.length === 1) break
      }
    }
    if (best < 0) {
      found++
      first ??= [...grid]
      return
    }
    for (const n of random ? shuffle(options, random) : options) {
      grid[best] = n
      go()
      if (found >= limit) return
    }
    grid[best] = 0
  }
  go()
  if (keep && first) g.splice(0, 81, ...first)
  return found
}

/** A full grid and a puzzle with a single answer, about `given` numbers showing. */
export function make(given = GIVEN, random = Math.random) {
  const answer = Array(81).fill(0)
  solve(answer, 1, true, random)
  const puzzle = [...answer]
  for (const i of shuffle([...Array(81).keys()], random)) {
    if (puzzle.filter(Boolean).length <= given) break
    const was = puzzle[i]
    puzzle[i] = 0
    if (solve(puzzle, 2) !== 1) puzzle[i] = was
  }
  return { answer, puzzle }
}

export class Sudoku extends Solo {
  get hint() { return 'Tap a square, then a number · three mistakes and it is over' }
  get unit() { return 'time' }

  build() {
    const a = this.area, { answer, puzzle } = make()
    this.answer = answer
    this.given = puzzle.map(Boolean)
    this.grid = [...puzzle]
    this.cell = Math.floor(Math.min((a.w - 12) / 9, (a.h - 130) / 9))
    this.gx = Math.round(this.w / 2 - (9 * this.cell) / 2)
    this.gy = Math.round(a.y + 4 + Math.max(0, (a.h - 130 - 9 * this.cell) / 2))
    this.sel = -1
    this.wrong = 0
    this.bad = null
    this.padY = this.gy + 9 * this.cell + 40
    this.key = Math.min(40, (this.field.w - 16) / 9 - 4)
  }

  padX(n) { return this.w / 2 + (n - 5) * (this.key + 4) }

  touchDown(id, x, y) {
    const cx = Math.floor((x - this.gx) / this.cell), cy = Math.floor((y - this.gy) / this.cell)
    if (cx >= 0 && cy >= 0 && cx < 9 && cy < 9) {
      this.sel = cy * 9 + cx
      return sfx('tick')
    }
    if (Math.abs(y - this.padY) < this.key * 0.75) for (let n = 1; n <= 9; n++) if (Math.abs(x - this.padX(n)) < this.key / 2 + 2) return this.enter(n)
  }

  enter(n) {
    const i = this.sel
    if (!this.live || i < 0 || this.given[i] || this.grid[i] === this.answer[i]) return buzz(4)
    if (this.answer[i] !== n) {
      this.wrong++
      this.bad = { i, n, t: this.time }
      sfx('hit')
      buzz(30)
      this.shake(4)
      if (this.wrong >= MISTAKES) {
        this.live = false
        this.stopped = this.time
        this.say('Out of tries', this.w / 2, this.h / 2, { size: 36, hold: 0.6 })
        this.after(1.2, () => this.finish(null))
      }
      return
    }
    this.grid[i] = n
    this.placed = { i, t: this.time }
    sfx('pop')
    buzz(10)
    // A finished row, column or box shines.
    const r = Math.floor(i / 9), c = i % 9, b = Math.floor(r / 3) * 27 + Math.floor(c / 3) * 3
    const groups = [[...Array(9).keys()].map(k => r * 9 + k), [...Array(9).keys()].map(k => k * 9 + c), [...Array(9).keys()].map(k => b + Math.floor(k / 3) * 9 + (k % 3))]
    for (const g of groups) if (g.every(k => this.grid[k])) {
      this.shine = { cells: g, t: this.time }
      sfx('cheer')
    }
    if (this.grid.every((v, k) => v === this.answer[k])) {
      this.live = false
      this.stopped = this.time
      this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, C.blue, '#8FE0A8'], 46)
      this.say('Solved!', this.w / 2, this.h / 2, { size: 46, color: C.yellow, hold: 0.6 })
      this.after(1.2, () => this.finish(Math.round(this.elapsed)))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'room', 'tables')
    const s = this.cell * 9
    box(ctx, this.gx - 10, this.gy - 4, s + 20, s + 20, 'rgba(36,33,59,0.3)', { r: 14 })
    box(ctx, this.gx - 10, this.gy - 10, s + 20, s + 20, '#FFFDF7', { stroke: C.ink, line: 4, r: 14 })
  }

  draw(ctx) {
    const c = this.cell, sel = this.sel, selVal = sel >= 0 ? this.grid[sel] : 0
    const sr = Math.floor(sel / 9), sc = sel % 9, sb = Math.floor(sr / 3) * 3 + Math.floor(sc / 3)
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), col = i % 9, x = this.gx + col * c, y = this.gy + r * c
      const b = Math.floor(r / 3) * 3 + Math.floor(col / 3)
      let fill = null
      if (sel >= 0 && (r === sr || col === sc || b === sb)) fill = '#E6EEFF'
      if (selVal && this.grid[i] === selVal) fill = '#C9DBFF'
      if (i === sel) fill = '#9FC0FF'
      if (this.shine && this.shine.cells.includes(i) && this.time - this.shine.t < 0.5) fill = `rgba(255,201,61,${0.8 * (1 - (this.time - this.shine.t) / 0.5)})`
      if (fill) box(ctx, x + 1, y + 1, c - 2, c - 2, fill, { r: 4 })
      const v = this.grid[i]
      if (v) {
        const pop = this.placed?.i === i ? 1 + 0.4 * Math.max(0, 1 - (this.time - this.placed.t) / 0.2) : 1
        label(ctx, String(v), x + c / 2, y + c / 2 + 1, c * 0.62, { fill: this.given[i] ? C.ink : '#2F6FE0', outline: null, scale: pop })
      } else if (this.bad?.i === i && this.time - this.bad.t < 0.8) {
        label(ctx, String(this.bad.n), x + c / 2 + Math.sin(this.time * 50) * 2, y + c / 2 + 1, c * 0.62, { fill: C.red, outline: null, alpha: 1 - (this.time - this.bad.t) / 0.8 })
      }
    }
    ctx.strokeStyle = C.ink
    for (let k = 0; k <= 9; k++) {
      ctx.lineWidth = k % 3 ? 1 : 3
      ctx.globalAlpha = k % 3 ? 0.35 : 1
      ctx.beginPath()
      ctx.moveTo(this.gx, this.gy + k * c)
      ctx.lineTo(this.gx + 9 * c, this.gy + k * c)
      ctx.moveTo(this.gx + k * c, this.gy)
      ctx.lineTo(this.gx + k * c, this.gy + 9 * c)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    // The number keys; a number placed nine times is done.
    for (let n = 1; n <= 9; n++) {
      const done = this.grid.filter(v => v === n).length === 9, x = this.padX(n), k = this.key
      box(ctx, x - k / 2, this.padY - k * 0.6 + 4, k, k * 1.2, C.ink, { r: 10 })
      box(ctx, x - k / 2, this.padY - k * 0.6, k, k * 1.2, done ? '#D8D2E0' : C.white, { stroke: C.ink, line: 3, r: 10 })
      label(ctx, String(n), x, this.padY + 1, k * 0.6, { fill: done ? '#9A93A8' : '#2F6FE0', outline: null })
    }
    const hearts = '♥'.repeat(MISTAKES - this.wrong) + '♡'.repeat(this.wrong)
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['LIVES', hearts] })
  }
}
