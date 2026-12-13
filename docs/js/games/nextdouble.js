// Next or Double: one to five once in every row and column. A white bead joins two numbers next to each other, a black bead a number and its
// double; with no bead they are neither. The same puzzle for both, on the board of Bigger or Smaller (games/futorace.js).

import { C, disc } from '../draw.js'
import { shuffle } from '../solo.js'
import { FutoRace } from './futorace.js'
import { N } from './futoshiki.js'

const ALL = [...Array(N * N).keys()]
/** Every pair of squares side by side. */
export const PAIRS = ALL.flatMap(i => [...(i % N < N - 1 ? [[i, i + 1]] : []), ...(i < N * (N - 1) ? [[i, i + N]] : [])])
/** 2 for a number and its double, 1 for numbers next to each other, else 0. One and two are both, and get the black bead. */
export const bead = (a, b) => (a === 2 * b || b === 2 * a ? 2 : Math.abs(a - b) === 1 ? 1 : 0)

const inLine = (i, j) => i !== j && (i % N === j % N || Math.floor(i / N) === Math.floor(j / N))

/** How many ways to fill it, two at most. */
export function ways({ given, beads }) {
  const g = Array(N * N).fill(0), near = ALL.map(() => [])
  PAIRS.forEach(([a, b], k) => { near[a].push([b, beads[k]]); near[b].push([a, beads[k]]) })
  for (const [i, v] of given) g[i] = v
  let n = 0
  const go = i => {
    if (n > 1) return
    if (i === N * N) return void n++
    for (const v of given.has(i) ? [given.get(i)] : [1, 2, 3, 4, 5]) {
      if (ALL.some(j => inLine(i, j) && g[j] === v) || near[i].some(([j, k]) => g[j] && bead(v, g[j]) !== k)) continue
      g[i] = v
      go(i + 1)
      g[i] = given.get(i) ?? 0
    }
  }
  go(0)
  return n
}

export function makeBeads(random = Math.random) {
  const [rows, cols, sym] = [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5]].map(l => shuffle(l, random))
  const sol = ALL.map(i => sym[(rows[Math.floor(i / N)] + cols[i % N]) % N]), p = { given: new Map(), beads: PAIRS.map(([a, b]) => bead(sol[a], sol[b])), sol }
  // One number to begin with, and more only until there is a single answer.
  for (const i of shuffle([...ALL], random)) { p.given.set(i, sol[i]); if (ways(p) === 1) return p }
}

/** Squares that break a rule: the same number twice in a line, or a pair that does not fit its bead. */
export function wrong(p, grid) {
  const out = new Set()
  grid.forEach((v, i) => { if (v && ALL.some(j => inLine(i, j) && grid[j] === v)) out.add(i) })
  PAIRS.forEach(([a, b], k) => { if (grid[a] && grid[b] && bead(grid[a], grid[b]) !== p.beads[k]) out.add(a).add(b) })
  return out
}

export class NextDouble extends FutoRace {
  get hint() { return 'One to five once in each row and column · white bead: next to each other · black bead: double · no bead: neither' }
  make() { return makeBeads() }
  clashes(grid) { return wrong(this.pz, grid) }
  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  clues(ctx, pl) {
    PAIRS.forEach(([a, b], k) => { if (this.pz.beads[k]) { const p = this.between(a, b, pl); disc(ctx, p.x, p.y, 7.5, this.pz.beads[k] === 2 ? C.ink : C.white, 3, false) } })
  }
}
