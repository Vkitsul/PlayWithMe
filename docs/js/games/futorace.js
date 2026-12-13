// Bigger or Smaller: the puzzle of Futoshiki (games/futoshiki.js) for two. One to five once in every row and column, and every
// sign between two squares has to be true. The same puzzle for both; first to fill it right wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { N, clashes, makePuzzle } from './futoshiki.js'

const STEP = 55, SIDE = 41, MID = 232

export class FutoRace extends Scene {
  get hint() { return 'One to five once in each row and column, and the signs must be true · tap a square, then a number · first to finish' }

  make() { return makePuzzle() }
  /** The squares that break a rule. */
  clashes(grid) { return clashes(this.pz, grid) }

  build() {
    this.pz = this.make()
    this.p = PLAYERS.map(() => ({ grid: Array.from({ length: N * N }, (_, i) => this.pz.given.get(i) ?? 0), pick: null }))
  }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2) * STEP, y: MID + (2 - Math.floor(i / N)) * STEP } }
  key(v) { return { x: this.W / 2 + (v - 3) * 64, y: 74 } }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const v = [1, 2, 3, 4, 5].find(k => Math.abs(this.key(k).x - l.x) < 31 && Math.abs(this.key(k).y - l.y) < 24)
    if (v === undefined) {
      const i = me.grid.findIndex((_, k) => Math.max(Math.abs(this.cell(k).x - l.x), Math.abs(this.cell(k).y - l.y)) < STEP / 2)
      if (i < 0 || this.pz.given.has(i)) return
      me.pick = i
      return sfx('tick')
    }
    if (me.pick === null) return
    me.grid[me.pick] = me.grid[me.pick] === v ? 0 : v
    sfx('tap')
    buzz(5)
    if (me.grid.includes(0) || this.clashes(me.grid).size) return
    sfx('cheer')
    this.finish(pl)
  }

  /** The middle between two squares, on the screen. */
  between(i, j, pl) { const q = this.cell(i), o = this.cell(j); return this.sp((q.x + o.x) / 2, (q.y + o.y) / 2, pl) }

  clues(ctx, pl, a) {
    for (const s of this.pz.ineq) {
      const p = this.between(s.a, s.b, pl)
      label(ctx, s.less ? '<' : '>', p.x, p.y, 23, { angle: a + (s.dir === 'v' ? Math.PI / 2 : 0), fill: C.yellow })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, bad = this.clashes(me.grid)
      me.grid.forEach((v, i) => {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - SIDE / 2, p.y - SIDE / 2, SIDE, SIDE, bad.has(i) ? '#FFB3A7' : this.pz.given.has(i) ? '#FFD98A' : me.pick === i ? C.yellow : C.cream, { stroke: C.ink, line: me.pick === i ? 6 : 3.5, r: 8 })
        if (on && v) label(ctx, `${v}`, p.x, p.y, 25, { angle: a })
      })
      if (on) this.clues(ctx, pl, a)
      for (const v of [1, 2, 3, 4, 5]) {
        const q = this.key(v), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 28, p.y - 22, 56, 44, C.white, { stroke: C.ink, line: 4, r: 13 })
        label(ctx, `${v}`, p.x, p.y, 25, { angle: a })
      }
      const t = this.sp(this.W / 2, 28, pl), left = g => g.filter(v => !v).length
      label(ctx, `${left(me.grid)} to fill · them ${left(this.p[1 - pl].grid)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
