// Futoshiki: fill the 5 by 5 grid so every row and column holds 1 to 5 once, and every < or > sign between two
// squares holds true. Tap a square, then a number. Clashes show in red.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, shuffle, tile } from '../solo.js'

export const N = 5

/** All the clue types: a given number, or a sign between square i and the one right of it (h) or below it (v). */
function signs(sol) {
  const out = []
  for (let i = 0; i < N * N; i++) {
    if (i % N < N - 1) out.push({ a: i, b: i + 1, dir: 'h', less: sol[i] < sol[i + 1] })
    if (i < N * (N - 1)) out.push({ a: i, b: i + N, dir: 'v', less: sol[i] < sol[i + N] })
  }
  return out
}

/** How many ways (0, 1 or 2+) the clues can be completed. */
export function count({ given, ineq }, limit = 2) {
  const g = Array(N * N).fill(0)
  for (const [i, v] of given) g[i] = v
  let found = 0
  const ok = (i, v) => {
    const c = i % N, r = Math.floor(i / N)
    for (let k = 0; k < N; k++) if ((k !== c && g[r * N + k] === v) || (k !== r && g[k * N + c] === v)) return false
    for (const s of ineq) {
      if (s.a !== i && s.b !== i) continue
      const x = s.a === i ? v : g[s.a], y = s.b === i ? v : g[s.b]
      if (x && y && (s.less ? x >= y : x <= y)) return false
    }
    return true
  }
  const go = i => {
    if (found >= limit) return
    if (i === N * N) return void found++
    if (given.has(i)) return ok(i, g[i]) && go(i + 1)
    for (let v = 1; v <= N; v++) if (ok(i, v)) {
      g[i] = v
      go(i + 1)
      g[i] = 0
    }
  }
  go(0)
  return found
}

/** A puzzle with one answer: clues are added at random until only the hidden square fits. */
export function makePuzzle(random = Math.random) {
  const rows = shuffle([...Array(N).keys()], random), cols = shuffle([...Array(N).keys()], random), sym = shuffle([1, 2, 3, 4, 5], random)
  const sol = Array.from({ length: N * N }, (_, i) => sym[(rows[Math.floor(i / N)] + cols[i % N]) % N])
  const pool = shuffle([...signs(sol), ...shuffle([...Array(N * N).keys()], random).slice(0, 8).map(i => ({ given: i }))], random)
  const p = { given: new Map(), ineq: [], sol }
  for (const clue of pool) {
    if (clue.given !== undefined) p.given.set(clue.given, sol[clue.given])
    else p.ineq.push(clue)
    if (p.ineq.length + p.given.size >= 6 && count(p) === 1) break
  }
  // Drop clues the answer does not need, signs first, so the puzzle stays lean.
  for (const s of [...p.ineq]) {
    p.ineq = p.ineq.filter(o => o !== s)
    if (count(p) !== 1) p.ineq.push(s)
  }
  for (const [i, v] of [...p.given]) {
    p.given.delete(i)
    if (count(p) !== 1) p.given.set(i, v)
  }
  // Signs alone can pin the answer, but a blank grid is a cold start: give one number.
  if (!p.given.size) { const i = Math.floor(random() * N * N); p.given.set(i, sol[i]) }
  return p
}

/** Squares breaking a rule: repeats in a row or column, or a sign that does not hold. */
export function clashes(p, grid) {
  const bad = new Set()
  for (let i = 0; i < N * N; i++) {
    if (!grid[i]) continue
    for (let j = i + 1; j < N * N; j++) if (grid[j] === grid[i] && (i % N === j % N || Math.floor(i / N) === Math.floor(j / N))) bad.add(i).add(j)
  }
  for (const s of p.ineq) if (grid[s.a] && grid[s.b] && (s.less ? grid[s.a] >= grid[s.b] : grid[s.a] <= grid[s.b])) bad.add(s.a).add(s.b)
  return bad
}

export class Futoshiki extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Tap a square, then a number · 1 to 5 once in every row and column' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 20) / (N + (N - 1) * 0.4), (a.h - 200) / (N + (N - 1) * 0.4)))
    this.g = Math.round(this.k * 0.4)
    const size = N * this.k + (N - 1) * this.g
    this.ox = Math.round(this.w / 2 - size / 2)
    this.oy = Math.round(a.y + 20)
    this.p = makePuzzle()
    this.grid = Array.from({ length: N * N }, (_, i) => this.p.given.get(i) ?? 0)
    this.sel = null
    const pw = Math.min(62, (a.w - 20) / 6 - 6)
    this.pads = [1, 2, 3, 4, 5, 0].map((v, k) => ({ v, x: this.w / 2 + (k - 2.5) * (pw + 6) - pw / 2, y: this.oy + size + 40, w: pw, h: 56 }))
    this.done = false
  }

  cell(i) { return { x: this.ox + (i % N) * (this.k + this.g), y: this.oy + Math.floor(i / N) * (this.k + this.g) } }

  drawStatic(ctx) { this.backdrop(ctx, 'garden') }

  touchDown(id, x, y) {
    if (this.done) return
    for (let i = 0; i < N * N; i++) {
      const c = this.cell(i)
      if (x >= c.x - 4 && x <= c.x + this.k + 4 && y >= c.y - 4 && y <= c.y + this.k + 4) {
        if (this.p.given.has(i)) return buzz(4)
        this.sel = i
        return sfx('tick')
      }
    }
    const pad = this.pads.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
    if (!pad || this.sel === null) return
    this.grid[this.sel] = pad.v
    sfx(pad.v ? 'tap' : 'tick')
    buzz(5)
    if (this.grid.every(Boolean) && !clashes(this.p, this.grid).size) {
      this.done = true
      this.sel = null
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + 140, [C.yellow, C.white, '#6CCB5F'], 50)
      this.say('Solved!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const k = this.k, g = this.g, bad = clashes(this.p, this.grid)
    for (let i = 0; i < N * N; i++) {
      const c = this.cell(i), fixed = this.p.given.has(i), sel = this.sel === i
      tile(ctx, c.x, c.y, k, k - 4, fixed ? '#E6DCC6' : sel ? '#FFE48A' : C.cream, { r: 12, depth: 4, line: sel ? 4 : 3 })
      if (this.grid[i]) label(ctx, `${this.grid[i]}`, c.x + k / 2, c.y + k / 2 - 2, k * 0.5, { fill: bad.has(i) ? '#E8303F' : fixed ? C.ink : '#3A62C9', outline: null })
    }
    for (const s of this.p.ineq) {
      const a = this.cell(s.a), h = s.dir === 'h'
      const x = h ? a.x + k + g / 2 : a.x + k / 2, y = h ? a.y + k / 2 - 2 : a.y + k + g / 2 - 2
      // The sign points at the smaller square.
      const sym = h ? (s.less ? '<' : '>') : s.less ? '∧' : '∨'
      label(ctx, sym, x, y, g * 0.95, { fill: bad.has(s.a) && bad.has(s.b) ? '#FF7A85' : C.white })
    }
    for (const b of this.pads) {
      tile(ctx, b.x, b.y, b.w, b.h, b.v ? C.cream : '#FFC1C8', { r: 16 })
      label(ctx, b.v ? `${b.v}` : '⌫', b.x + b.w / 2, b.y + b.h / 2 - 2, b.v ? 28 : 22, { fill: C.ink, outline: null })
    }
    this.drawHud(ctx, this.clock, { title: 'TIME' })
  }
}
