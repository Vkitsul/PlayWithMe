// Nonogram Race: both players solve the same little picture puzzles. The numbers by each row and column give the
// runs of filled squares in it. Tap a square to fill it; a wrong square costs you a short freeze. First to solve two
// pictures wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const N = 5, PUZZLES = 2, FREEZE = 1.2

/** Runs of filled squares in a line, e.g. [1, 1, 0, 1, 1] → [2, 2]; an empty line is [0]. */
export function runs(line) {
  const out = []
  let n = 0
  for (const v of line) if (v) n++
    else if (n) out.push(n), (n = 0)
  if (n) out.push(n)
  return out.length ? out : [0]
}

/** A random picture with every row and column used at least once. */
export function picture(random = Math.random) {
  for (;;) {
    const g = Array.from({ length: N * N }, () => (random() < 0.55 ? 1 : 0))
    const rows = [...Array(N).keys()].every(r => g.slice(r * N, r * N + N).some(Boolean))
    const cols = [...Array(N).keys()].every(c => [...Array(N).keys()].some(r => g[r * N + c]))
    if (rows && cols) return g
  }
}

export class NonogramRace extends Scene {
  get hint() { return 'Numbers give the runs of filled squares in each row and column · tap to fill · wrong squares freeze you' }

  build() {
    this.pics = Array.from({ length: PUZZLES }, () => picture())
    this.p = PLAYERS.map(() => ({ k: 0, got: Array(N * N).fill(0), freeze: 0 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  get cell() { return Math.min((this.W - 100) / N, (this.H - 190) / N, 52) }
  /** Square i of the grid, in its player's coordinates; clues sit to the left and beyond the far edge. */
  sq(i) { const c = this.cell; return { x: this.W / 2 + 30 + ((i % N) - (N - 1) / 2) * c, y: 90 + (N - 1 - Math.floor(i / N)) * c } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time < me.freeze || me.k >= PUZZLES) return
    const l = this.lp(x, y, pl), c = this.cell, pic = this.pics[me.k]
    const i = me.got.findIndex((_, j) => Math.abs(this.sq(j).x - l.x) < c / 2 && Math.abs(this.sq(j).y - l.y) < c / 2)
    if (i < 0 || me.got[i]) return
    if (!pic[i]) {
      me.got[i] = -1
      me.freeze = this.time + FREEZE
      sfx('thud')
      return buzz(30)
    }
    me.got[i] = 1
    sfx('tick')
    buzz(4)
    if (pic.some((v, j) => v && me.got[j] !== 1)) return
    me.k++
    me.got = Array(N * N).fill(0)
    sfx(me.k >= PUZZLES ? 'cheer' : 'pop')
    if (me.k >= PUZZLES && !this.over) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.cell, frozen = this.time < me.freeze
      if (me.k >= PUZZLES) continue
      const pic = this.pics[me.k]
      me.got.forEach((g, i) => {
        const q = this.sq(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - c / 2 + 1.5, p.y - c / 2 + 1.5, c - 3, c - 3, g > 0 ? PLAYER_COLOR[pl] : '#FFFDF7', { stroke: C.ink, line: 2, r: 5 })
        if (g < 0) label(ctx, '✕', p.x, p.y, c * 0.5, { fill: '#E0364F', outline: null })
      })
      for (let r = 0; r < N; r++) {
        const q = this.sq(r * N), p = this.sp(q.x - c * 0.6 - 30, q.y, pl)
        label(ctx, runs(pic.slice(r * N, r * N + N)).join(' '), p.x, p.y, 15, { angle: a, fill: C.ink, outline: null })
      }
      for (let col = 0; col < N; col++) {
        const line = [...Array(N).keys()].map(r => pic[r * N + col]), q = this.sq(col), rs = runs(line)
        rs.forEach((n, k) => {
          const p = this.sp(q.x, this.sq(0).y + c * 0.75 + (rs.length - 1 - k) * 17, pl)
          label(ctx, String(n), p.x, p.y, 15, { angle: a, fill: C.ink, outline: null })
        })
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, frozen ? 'Oops!' : `Picture ${me.k + 1} of ${PUZZLES}`, t.x, t.y, 17, { angle: a, fill: frozen ? '#FFB3BB' : C.white })
    }
  }
}
