// Magic Square: put the numbers into the square so that every row, every column and both diagonals make the same sum. Some are
// there already. The same squares for both. First to finish three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

/** [how many numbers are given, steps between them, up to how much is added to all]. */
export const SQUARES = [[4, 1, 0], [4, 1, 6], [3, 2, 5]]
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
const OLD = [2, 7, 6, 9, 5, 1, 4, 3, 8], CELL = 64, MID = 246

export const magic = (g, sum) => LINES.every(l => l.reduce((s, i) => s + g[i], 0) === sum)

/** The answer, the given squares, the numbers to place (in order) and the sum. */
export function square([given, step, most], random = Math.random) {
  let g = OLD
  for (let k = Math.floor(random() * 4); k > 0; k--) g = g.map((_, i) => g[(2 - (i % 3)) * 3 + Math.floor(i / 3)])
  if (random() < 0.5) g = g.map((_, i) => g[Math.floor(i / 3) * 3 + 2 - (i % 3)])
  const more = most && 1 + Math.floor(random() * most), answer = g.map(v => v * step + more)
  for (;;) {
    const keep = [...Array(9).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).slice(0, given).map(v => v[1]), rest = answer.filter((_, i) => !keep.includes(i)).sort((a, b) => a - b)
    // One answer only.
    let n = 0
    const fill = (h, left) => {
      if (LINES.some(l => l.every(i => h[i] !== null) && l.reduce((s, i) => s + h[i], 0) !== answer[4] * 3)) return
      const i = h.indexOf(null)
      if (i < 0) return void n++
      for (const v of left) fill(h.map((w, j) => (j === i ? v : w)), left.filter(w => w !== v))
    }
    fill(answer.map((v, i) => (keep.includes(i) ? v : null)), rest)
    if (n === 1) return { answer, keep, rest, sum: answer[4] * 3 }
  }
}

export class MagicSquare extends Scene {
  get hint() { return 'Tap a number, then its square, tap a square to take it back · all rows, columns and diagonals alike · first to three' }

  build() {
    this.all = SQUARES.map(s => square(s))
    this.p = PLAYERS.map(() => { const me = { k: 0 }; this.clear(me); return me })
  }

  /** Puts the next square in front of a player. */
  clear(me) { const g = this.all[me.k]; Object.assign(me, { g: g.answer.map((v, i) => (g.keep.includes(i) ? v : null)), pick: null }) }

  cell(i) { return { x: this.W / 2 + ((i % 3) - 1) * CELL, y: MID + (Math.floor(i / 3) - 1) * CELL } }
  tray(i, n) { return { x: this.W / 2 + (i - (n - 1) / 2) * 59, y: 88 } }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k]
    if (!this.live || this.over) return
    const t = g.rest.findIndex((_, i) => { const q = this.tray(i, g.rest.length); return Math.abs(q.x - l.x) < 29 && Math.abs(q.y - l.y) < 32 })
    if (t >= 0 && !me.g.includes(g.rest[t])) {
      me.pick = g.rest[t]
      return sfx('tick')
    }
    const i = me.g.findIndex((_, k) => Math.max(Math.abs(this.cell(k).x - l.x), Math.abs(this.cell(k).y - l.y)) < CELL / 2)
    if (i < 0 || g.keep.includes(i) || (me.g[i] === null && me.pick === null)) return
    me.g[i] = me.pick
    me.pick = null
    sfx('tap')
    buzz(5)
    if (me.g.includes(null) || !magic(me.g, g.sum)) return
    sfx('cheer')
    if (me.k === SQUARES.length - 1) return this.finish(pl)
    me.k++
    this.clear(me)
    this.pop('Magic!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, full = !me.g.includes(null)
      me.g.forEach((v, i) => {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl), off = full && LINES.some(l => l.includes(i) && l.reduce((s, j) => s + me.g[j], 0) !== g.sum)
        box(ctx, p.x - CELL / 2 + 2, p.y - CELL / 2 + 2, CELL - 4, CELL - 4, g.keep.includes(i) ? '#FFD98A' : off ? '#FFB3A7' : C.cream, { stroke: C.ink, line: 4, r: 10 })
        if (on && v !== null) label(ctx, `${v}`, p.x, p.y, 30, { angle: a })
      })
      if (on) g.rest.forEach((v, i) => {
        const q = this.tray(i, g.rest.length), p = this.sp(q.x, q.y, pl), used = me.g.includes(v)
        box(ctx, p.x - 27, p.y - 27, 54, 54, used ? '#6E6A86' : me.pick === v ? C.yellow : C.white, { stroke: C.ink, line: 4, r: 14 })
        if (!used) label(ctx, `${v}`, p.x, p.y, 26, { angle: a })
      })
      const t = this.sp(this.W / 2, 28, pl), s = this.sp(this.W / 2, 366, pl)
      label(ctx, `Square ${me.k + 1} of ${SQUARES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
      if (on) label(ctx, `Every line makes ${g.sum}`, s.x, s.y, 22, { angle: a, fill: C.yellow })
    }
  }
}
