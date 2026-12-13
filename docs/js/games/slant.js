// Slanted Slats: every square of the lattice gets one slat, leaning left or right. A number says how many slats meet at that corner, and
// the slats never close a ring. Tap a square to lean its slat. The same lattice for both; first to finish it.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 5
const SIDE = 58, Y = 212, ALL = [...Array(N * N).keys()], M = N + 1

/** The two corners slat i joins: 1 leans like /, 2 like \. Corners count from the near left, as the squares do. */
export const ends = (i, v) => { const k = Math.floor(i / N) * M + (i % N); return v === 1 ? [k, k + M + 1] : [k + 1, k + M] }

export function meet(grid) {
  const n = Array(M * M).fill(0)
  grid.forEach((v, i) => { if (v) for (const k of ends(i, v)) n[k]++ })
  return n
}

/** The slats that are part of a closed ring: what is left after taking away every loose end. */
export function ringed(grid) {
  const left = new Set(ALL.filter(i => grid[i]))
  for (let was = -1; was !== left.size;) {
    was = left.size
    const n = meet(grid.map((v, i) => (left.has(i) ? v : 0)))
    for (const i of left) if (ends(i, grid[i]).some(k => n[k] < 2)) left.delete(i)
  }
  return left
}

/** The numbers shown, null where there is none. */
export function makeBoard(random = Math.random) {
  const grid = Array(N * N).fill(0)
  for (const [, i] of ALL.map(i => [random(), i]).sort((a, b) => a[0] - b[0])) {
    grid[i] = random() < 0.5 ? 1 : 2
    if (ringed(grid).size) grid[i] = 3 - grid[i]
  }
  return { grid, nums: meet(grid).map(v => (random() < 0.68 ? v : null)) }
}

export const solved = (nums, grid) => { const n = meet(grid); return grid.every(v => v) && nums.every((v, k) => v === null || v === n[k]) && !ringed(grid).size }

export class Slant extends Scene {
  get hint() { return 'Tap to lean a slat · a number counts the slats that meet there · they never close a ring' }

  build() {
    this.nums = makeBoard().nums
    this.p = PLAYERS.map(() => Array(N * N).fill(0))
  }

  corner(k) { return { x: this.W / 2 + ((k % M) - N / 2) * SIDE, y: Y + (Math.floor(k / M) - N / 2) * SIDE } }
  at(i) { const p = this.corner(Math.floor(i / N) * M + (i % N)); return { x: p.x + SIDE / 2, y: p.y + SIDE / 2 } }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.findIndex(k => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0) return
    me[i] = (me[i] + 1) % 3
    sfx('tap')
    buzz(5)
    if (!solved(this.nums, me)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, Y, pl), t = this.sp(this.W / 2, 32, pl), n = meet(me), ring = ringed(me), k = SIDE * N, put = q => this.sp(q.x, q.y, pl)
      box(ctx, m.x - k / 2 - 16, m.y - k / 2 - 16, k + 32, k + 32, '#8FCB6B', { stroke: C.ink, line: 5, r: 16 })
      for (const i of ALL) { const p = put(this.at(i)); box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, '#FFF4D6', { r: 5 }) }
      me.forEach((v, i) => {
        if (!v) return
        const [p, q] = ends(i, v).map(c => put(this.corner(c)))
        seg(ctx, p.x, p.y, q.x, q.y, C.ink, 11)
        seg(ctx, p.x, p.y, q.x, q.y, ring.has(i) ? '#FF5A5A' : PLAYER_COLOR[pl], 6)
      })
      if (!this.live && !this.over) continue
      this.nums.forEach((v, c) => {
        if (v === null) return
        const p = put(this.corner(c)), open = ALL.filter(i => !me[i] && [1, 2].some(w => ends(i, w).includes(c))).length
        disc(ctx, p.x, p.y, 12.5, n[c] > v || n[c] + open < v ? '#FF8A7A' : n[c] === v && !open ? '#9BE08A' : C.white, 3, false)
        label(ctx, `${v}`, p.x, p.y, 17, { angle: a, fill: C.ink, outline: null })
      })
      const left = g => g.filter(v => !v).length
      label(ctx, ring.size ? 'Red slats close a ring!' : `${left(me)} to go · them ${left(this.p[1 - pl])}`, t.x, t.y, 17, { angle: a, fill: ring.size ? '#FF8A7A' : C.white })
    }
  }
}
