// Sums Across: the puzzle of Cross Sums (games/crosssums.js) for two. Fill the white squares with one to nine; every run makes the sum
// written at its beginning, with no number twice in it. The same puzzle for both; first to fill it right.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { N, clashes, makePuzzle, solved } from './crosssums.js'

const SIDE = 47, MID = 238

export class CrossRace extends Scene {
  get hint() { return 'Tap a square, then a number · each run makes its sum, with no number twice in it · first to finish' }

  build() {
    this.pz = makePuzzle()
    this.p = PLAYERS.map(() => ({ grid: Array(N * N).fill(0), pick: null }))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: MID + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }
  key(v) { return { x: this.W / 2 + (v - 5) * 40, y: 66 } }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const v = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(k => Math.abs(this.key(k).x - l.x) < 20 && Math.abs(this.key(k).y - l.y) < 26)
    if (v === undefined) {
      const i = this.pz.white.findIndex((w, k) => w && Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
      if (i < 0) return
      me.pick = i
      return sfx('tick')
    }
    if (me.pick === null) return
    me.grid[me.pick] = me.grid[me.pick] === v ? 0 : v
    sfx('tap')
    buzz(5)
    if (!solved(this.pz, me.grid)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, bad = clashes(this.pz, me.grid), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 24, pl), left = g => this.pz.white.filter((w, i) => w && !g[i]).length
      box(ctx, m.x - (N * SIDE) / 2 - 5, m.y - (N * SIDE) / 2 - 5, N * SIDE + 10, N * SIDE + 10, '#4A3A5E', { stroke: C.ink, line: 4, r: 12 })
      this.pz.white.forEach((w, i) => {
        if (!w) return
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, bad.has(i) ? '#FFB3A7' : me.pick === i ? C.yellow : C.cream, { r: 7 })
        if (me.grid[i]) label(ctx, `${me.grid[i]}`, p.x, p.y, 25, { angle: a })
      })
      // Sums across stand top right in their dark square, sums down bottom left.
      if (on) for (const r of this.pz.runs) {
        const q = this.at(r.clue), k = r.dir === 'across' ? 1 : -1, p = this.sp(q.x + 10 * k, q.y + 10 * k, pl)
        label(ctx, `${r.sum}${k > 0 ? '›' : ''}`, p.x, p.y, 16, { angle: a, fill: k > 0 ? '#9FE3FF' : '#FFD98A' })
      }
      for (let v = 1; v < 10; v++) { const q = this.key(v), p = this.sp(q.x, q.y, pl); box(ctx, p.x - 18, p.y - 22, 36, 44, C.white, { stroke: C.ink, line: 4, r: 11 }); label(ctx, `${v}`, p.x, p.y, 23, { angle: a }) }
      label(ctx, `${left(me.grid)} to fill · them ${left(this.p[1 - pl].grid)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
