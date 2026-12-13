// Thermometers: each one fills from its bulb upwards. The numbers say how many squares of each row and column are full. Tap a
// thermometer to fill it up to there. The same board for both; first to get every number right.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { N, SIDE, X, Y, counts, edges, spot } from './fleetcount.js'

/** Thermometers of two to four squares, bulb first, over the whole board. */
export function lay(random = Math.random) {
  for (;;) {
    const free = new Set(Array(N * N).keys()), lines = []
    for (let i = 0; i < N * N; i++) {
      if (!free.has(i)) continue
      // Across or down from the first free square; the bulb may be at either end.
      const runs = []
      for (const d of [1, N]) for (let n = 2; n <= 4; n++) {
        const line = [...Array(n).keys()].map(k => i + k * d)
        if (line.every(j => free.has(j)) && (d === N || Math.floor(line.at(-1) / N) === Math.floor(i / N))) runs.push(line)
      }
      if (!runs.length) break
      const line = runs[Math.floor(random() * runs.length)]
      for (const j of line) free.delete(j)
      lines.push(random() < 0.5 ? line : line.reverse())
    }
    if (!free.size) return lines
  }
}

export const full = (lines, levels) => new Set(lines.flatMap((l, k) => l.slice(0, levels[k])))

export function makeBoard(random = Math.random) {
  for (;;) {
    const lines = lay(random), want = counts(full(lines, lines.map(l => Math.floor(random() * (l.length + 1))))), sum = want.rows.reduce((s, v) => s + v, 0)
    if (sum > 12 && sum < 25) return { lines, want }
  }
}

export const solved = ({ lines, want }, levels) => JSON.stringify(counts(full(lines, levels))) === JSON.stringify(want)

export class Thermometers extends Scene {
  get hint() { return 'Fill from the bulb up · the numbers count the full squares in each row and column · tap again to lower it' }

  build() {
    this.b = makeBoard()
    this.p = PLAYERS.map(() => this.b.lines.map(() => 0))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [...Array(N * N).keys()].findIndex(k => Math.max(Math.abs(spot(k).x - l.x), Math.abs(spot(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0) return
    const me = this.p[pl], k = this.b.lines.findIndex(line => line.includes(i)), to = this.b.lines[k].indexOf(i) + 1
    me[k] = me[k] === to ? to - 1 : to
    sfx(me[k] === to ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.b, me)) return
    sfx('cheer')
    this.finish(pl)
  }

  right(pl) { const { want } = this.b, now = counts(full(this.b.lines, this.p[pl])); return [...want.rows.map((v, k) => v === now.rows[k]), ...want.cols.map((v, k) => v === now.cols[k])].filter(Boolean).length }

  draw(ctx) {
    const on = this.live || this.over
    for (const pl of PLAYERS) {
      const me = this.p[pl], m = this.sp(X, Y, pl), at = i => { const q = spot(i); return this.sp(q.x, q.y, pl) }, t = this.sp(this.W / 2, 30, pl)
      box(ctx, m.x - (N * SIDE) / 2 - 6, m.y - (N * SIDE) / 2 - 6, N * SIDE + 12, N * SIDE + 12, '#3C6FA8', { stroke: C.ink, line: 5, r: 14 })
      for (let i = 0; i < N * N; i++) { const p = at(i); box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, '#CFE6F7', { r: 7 }) }
      if (!on) continue
      this.b.lines.forEach((line, k) => {
        const a = at(line[0]), z = at(line.at(-1)), b = at(line[Math.max(0, me[k] - 1)])
        for (const [w, col] of [[21, C.ink], [14, '#FFFDF4']]) { seg(ctx, a.x, a.y, z.x, z.y, col, w); disc(ctx, a.x, a.y, w === 21 ? 18.5 : 15, col, 0, false) }
        if (me[k]) { seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 10); disc(ctx, a.x, a.y, 13, PLAYER_COLOR[pl], 0, false) }
      })
      edges(this, ctx, pl, this.b.want, counts(full(this.b.lines, me)))
      label(ctx, `${this.right(pl)} of ${2 * N} numbers right · them ${this.right(1 - pl)}`, t.x, t.y, 16, { angle: this.angle(pl) })
    }
  }
}
