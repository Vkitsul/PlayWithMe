// Cross Sums: fill the white squares with 1 to 9. Each run of white squares adds up to the clue at its start
// (across clues top right, down clues bottom left), and no number repeats inside a run.

import { buzz, sfx } from '../engine.js'
import { C, box, label, seg } from '../draw.js'
import { Solo, shuffle, tile } from '../solo.js'

/** The grid is N by N; the top row and left column only hold clues. */
export const N = 6

const at = (r, c) => r * N + c

/** Every run of two or more white squares, across and down: { cells, clue, dir }. */
export function runs(white) {
  const out = []
  for (const dir of ['across', 'down']) for (let a = 0; a < N; a++) {
    let run = []
    for (let b = 0; b <= N; b++) {
      const i = b < N ? (dir === 'across' ? at(a, b) : at(b, a)) : -1
      if (i >= 0 && white[i]) { run.push(i); continue }
      if (run.length > 1) out.push({ cells: run, clue: dir === 'across' ? run[0] - 1 : run[0] - N, dir })
      run = []
    }
  }
  return out
}

/** A random pattern where every white square sits in an across run and a down run of 2 to 5, filled in. */
export function makePuzzle(random = Math.random) {
  for (;;) {
    const white = Array(N * N).fill(false)
    for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) white[at(r, c)] = true
    // Black squares in pairs, half a turn apart, keep the grid balanced.
    for (let k = 0; k < 3; k++) {
      const r = 1 + Math.floor(random() * (N - 1)), c = 1 + Math.floor(random() * (N - 1))
      white[at(r, c)] = white[at(N - r, N - c)] = false
    }
    const rs = runs(white)
    const count = new Map()
    for (const run of rs) for (const i of run.cells) count.set(i, (count.get(i) ?? 0) + 1)
    if (white.some((w, i) => w && count.get(i) !== 2) || rs.length < 6) continue
    const sol = fill(white, rs, random)
    if (sol) return { white, runs: rs.map(run => ({ ...run, sum: run.cells.reduce((s, i) => s + sol[i], 0) })), sol }
  }
}

/** Digits for every white square with no repeat in a run, by backtracking in random order. */
function fill(white, rs, random) {
  const g = Array(N * N).fill(0), mine = i => rs.filter(r => r.cells.includes(i))
  const cells = white.flatMap((w, i) => (w ? [i] : []))
  const go = k => {
    if (k === cells.length) return true
    const i = cells[k], used = new Set(mine(i).flatMap(r => r.cells.map(j => g[j])))
    for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) if (!used.has(v)) {
      g[i] = v
      if (go(k + 1)) return true
    }
    g[i] = 0
    return false
  }
  return go(0) ? g : null
}

/** Squares breaking a rule: a repeat in a run, or a full run with the wrong sum. */
export function clashes(p, grid) {
  const bad = new Set()
  for (const run of p.runs) {
    const vals = run.cells.map(i => grid[i])
    run.cells.forEach((i, k) => vals[k] && vals.indexOf(vals[k]) !== k && bad.add(i).add(run.cells[vals.indexOf(vals[k])]))
    if (vals.every(Boolean) && vals.reduce((s, v) => s + v, 0) !== run.sum) run.cells.forEach(i => bad.add(i))
  }
  return bad
}

export const solved = (p, grid) => p.white.every((w, i) => !w || grid[i]) && !clashes(p, grid).size

export class CrossSums extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Tap a square, then a number · each run adds up to its clue, no repeats' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 16) / N, (a.h - 170) / N))
    this.ox = Math.round(this.w / 2 - (N * this.k) / 2)
    this.oy = Math.round(a.y + 14)
    this.p = makePuzzle()
    this.grid = Array(N * N).fill(0)
    this.sel = null
    const pw = Math.min(62, (a.w - 20) / 5 - 6)
    this.pads = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((v, k) => ({ v, x: this.w / 2 + ((k % 5) - 2.5) * (pw + 6) + 3, y: this.oy + N * this.k + 24 + Math.floor(k / 5) * 60, w: pw, h: 52 }))
    this.done = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'lab') }

  touchDown(id, x, y) {
    if (this.done) return
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k)
    if (c >= 0 && c < N && r >= 0 && r < N) {
      if (!this.p.white[at(r, c)]) return buzz(4)
      this.sel = at(r, c)
      return sfx('tick')
    }
    const pad = this.pads.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
    if (!pad || this.sel === null) return
    this.grid[this.sel] = pad.v
    sfx(pad.v ? 'tap' : 'tick')
    buzz(5)
    if (solved(this.p, this.grid)) {
      this.done = true
      this.sel = null
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + 140, [C.yellow, C.white, '#6CCB5F'], 50)
      this.say('Solved!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const k = this.k, bad = clashes(this.p, this.grid), clue = new Map()
    for (const run of this.p.runs) clue.set(`${run.clue}${run.dir}`, run.sum)
    for (let i = 0; i < N * N; i++) {
      const x = this.ox + (i % N) * k, y = this.oy + Math.floor(i / N) * k
      if (this.p.white[i]) {
        tile(ctx, x + 2, y + 2, k - 4, k - 7, this.sel === i ? '#FFE48A' : C.cream, { r: 10, depth: 3, line: this.sel === i ? 4 : 3 })
        if (this.grid[i]) label(ctx, `${this.grid[i]}`, x + k / 2, y + k / 2 - 2, k * 0.5, { fill: bad.has(i) ? '#E8303F' : '#3A62C9', outline: null })
        continue
      }
      const across = clue.get(`${i}across`), down = clue.get(`${i}down`)
      box(ctx, x + 2, y + 2, k - 4, k - 4, across || down ? '#3D3A66' : 'rgba(36,33,59,0.35)', { r: 8 })
      if (!across && !down) continue
      seg(ctx, x + 6, y + 6, x + k - 6, y + k - 6, 'rgba(255,255,255,0.3)', 2)
      if (across) label(ctx, `${across}`, x + k * 0.7, y + k * 0.3, k * 0.3, { fill: C.yellow, outline: null })
      if (down) label(ctx, `${down}`, x + k * 0.3, y + k * 0.7, k * 0.3, { fill: '#9FE0FF', outline: null })
    }
    for (const b of this.pads) {
      tile(ctx, b.x, b.y, b.w, b.h, b.v ? C.cream : '#FFC1C8', { r: 16 })
      label(ctx, b.v ? `${b.v}` : '⌫', b.x + b.w / 2, b.y + b.h / 2 - 2, b.v ? 26 : 22, { fill: C.ink, outline: null })
    }
    this.drawHud(ctx, this.clock, { title: 'TIME' })
  }
}
