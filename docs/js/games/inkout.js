// Ink Out: the puzzle of Shade Out (games/shadeout.js) for two. Paint squares black until no number comes twice in a row or a column.
// Black squares never touch side by side, and the white ones all hang together. The same sheet for both; first one done.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'
import { N, clashes, joined, makePuzzle, solved } from './shadeout.js'

const SIDE = 52, MID = 216

export class InkOut extends Scene {
  get hint() { return 'Black out the repeats in each row and column · blacks never side by side, whites all joined · tap again for a ring, a sure white' }

  build() {
    this.grid = makePuzzle().grid
    this.p = PLAYERS.map(() => ({ dark: new Set(), sure: new Set() }))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: MID + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.grid.findIndex((_, k) => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) <= SIDE / 2)
    if (!this.live || this.over || i < 0) return
    if (me.dark.delete(i)) me.sure.add(i)
    else if (!me.sure.delete(i)) me.dark.add(i)
    sfx(me.dark.has(i) ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.grid, me.dark)) return
    sfx('cheer')
    this.finish(pl)
  }

  /** Numbers still there twice in a line. */
  left(me) { return this.grid.filter((v, i) => !me.dark.has(i) && this.grid.some((w, j) => j !== i && w === v && !me.dark.has(j) && (j % N === i % N || Math.floor(j / N) === Math.floor(i / N)))).length }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), bad = clashes(this.grid, me.dark, me.sure), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 34, pl), on = this.live || this.over
      box(ctx, m.x - (N * SIDE) / 2 - 7, m.y - (N * SIDE) / 2 - 7, N * SIDE + 14, N * SIDE + 14, '#7A5236', { stroke: C.ink, line: 5, r: 14 })
      this.grid.forEach((v, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), dark = me.dark.has(i)
        box(ctx, p.x - SIDE / 2 + 2, p.y - SIDE / 2 + 2, SIDE - 4, SIDE - 4, bad.has(i) ? (dark ? '#A8323F' : '#FFB3A7') : dark ? '#2B2740' : C.cream, { r: 8 })
        if (me.sure.has(i)) { circle(ctx, p.x, p.y, 19); ctx.lineWidth = 3; ctx.strokeStyle = '#37A86A'; ctx.stroke() }
        if (on) label(ctx, `${v}`, p.x, p.y, 25, dark ? { angle: a, fill: '#8A84A6', outline: null } : { angle: a })
      })
      const n = this.left(me)
      label(ctx, n || joined(me.dark) ? `${n} repeats left · them ${this.left(this.p[1 - pl])}` : 'The white ones must hang together', t.x, t.y, 17, { angle: a })
    }
  }
}
