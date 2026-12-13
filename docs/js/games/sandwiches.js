// Sandwiches: one to five once in every row and column. The number at the end of a row says what lies between its one and its five, added up;
// zero means they touch. The same puzzle for both, on the board of Bigger or Smaller (games/futorace.js).

import { C, label } from '../draw.js'
import { shuffle } from '../solo.js'
import { FutoRace } from './futorace.js'
import { N } from './futoshiki.js'

const ALL = [...Array(N * N).keys()], IDX = [0, 1, 2, 3, 4]
/** The squares of every row, then of every column. */
export const LINES = [...IDX.map(r => IDX.map(c => r * N + c)), ...IDX.map(c => IDX.map(r => r * N + c))]

/** What lies between the one and the five, or -1 while one of them or something between is missing. */
export function filling(line) {
  const a = line.indexOf(1), b = line.indexOf(5)
  if (a < 0 || b < 0) return -1
  const mid = line.slice(Math.min(a, b) + 1, Math.max(a, b))
  return mid.includes(0) ? -1 : mid.reduce((n, v) => n + v, 0)
}

/** How many ways to fill it, two at most. */
export function ways({ given, sums }) {
  const g = Array(N * N).fill(0)
  for (const [i, v] of given) g[i] = v
  let n = 0
  const go = i => {
    if (n > 1) return
    if (i === N * N) return void n++
    const r = Math.floor(i / N), c = i % N
    for (const v of given.has(i) ? [given.get(i)] : [1, 2, 3, 4, 5]) {
      if (LINES[r].some(j => j !== i && g[j] === v) || LINES[N + c].some(j => j !== i && g[j] === v)) continue
      g[i] = v
      if ([r, N + c].every(k => { const s = filling(LINES[k].map(j => g[j])); return s < 0 || s === sums[k] })) go(i + 1)
      g[i] = given.get(i) ?? 0
    }
  }
  go(0)
  return n
}

export function makeSandwich(random = Math.random) {
  const [rows, cols, sym] = [IDX, IDX, [1, 2, 3, 4, 5]].map(l => shuffle([...l], random))
  const sol = ALL.map(i => sym[(rows[Math.floor(i / N)] + cols[i % N]) % N]), p = { given: new Map(), sums: LINES.map(l => filling(l.map(i => sol[i]))), sol }
  for (const i of shuffle([...ALL], random)) { p.given.set(i, sol[i]); if (ways(p) === 1) return p }
}

/** Squares that break a rule: a number twice in a line, or a one and a five with the wrong filling. */
export function wrong(p, grid) {
  const out = new Set()
  LINES.forEach((l, k) => {
    const v = l.map(i => grid[i]), s = filling(v)
    l.forEach((i, a) => { if (v[a] && v.indexOf(v[a]) !== v.lastIndexOf(v[a])) out.add(i) })
    if (s >= 0 && s !== p.sums[k]) for (const x of [1, 5]) out.add(l[v.indexOf(x)])
  })
  return out
}

export class Sandwiches extends FutoRace {
  get hint() { return 'One to five once in each row and column · the number outside: what lies between the 1 and the 5, added up' }
  make() { return makeSandwich() }
  clashes(grid) { return wrong(this.pz, grid) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  clues(ctx, pl, a) {
    this.pz.sums.forEach((s, k) => {
      const q = this.cell(k < N ? k * N : k - N), p = this.sp(k < N ? q.x - 41 : q.x, k < N ? q.y : q.y + 38, pl)
      label(ctx, `${s}`, p.x, p.y, 22, { angle: a, fill: C.yellow })
    })
  }
}
