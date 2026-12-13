// Seven Stars: the puzzle of Star Garden (games/stargarden.js) for two. One star in every row, every column and every bed, and no two
// of them touch, not even at a corner. The same garden for both; first to plant all seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'
import { N, clashes, makePuzzle, solved } from './stargarden.js'

const SIDE = 45, MID = 214, BEDS = ['#FFB3C7', '#FFD98A', '#B8E68C', '#9FD8FF', '#C9B5FF', '#FFC09A', '#8FE3C8']

export class StarPlot extends Scene {
  get hint() { return 'One star in every row, column and colour, never touching · tap for a star, again for a dot, again to clear' }

  build() {
    this.beds = makePuzzle().beds
    /** 0 nothing, 1 a star, 2 a dot. */
    this.p = PLAYERS.map(() => Array(N * N).fill(0))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: MID + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = me.findIndex((_, k) => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) <= SIDE / 2)
    if (!this.live || this.over || i < 0) return
    me[i] = (me[i] + 1) % 3
    sfx(me[i] === 1 ? 'pop' : 'tick')
    buzz(5)
    if (!solved(this.beds, me)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), bad = clashes(this.beds, me), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 32, pl), stars = g => g.filter(v => v === 1).length
      box(ctx, m.x - (N * SIDE) / 2 - 7, m.y - (N * SIDE) / 2 - 7, N * SIDE + 14, N * SIDE + 14, C.ink, { r: 12 })
      me.forEach((v, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), on = this.live || this.over
        // A thin gap inside a bed, a thick one between two.
        const gap = (dx, dy) => { const c = (i % N) + dx, r = Math.floor(i / N) - dy; return c < 0 || r < 0 || c >= N || r >= N || this.beds[r * N + c] !== this.beds[i] ? 2.5 : 0.5 }, f = pl ? -1 : 1
        const [l, rt, up, dn] = [gap(-f, 0), gap(f, 0), gap(0, f), gap(0, -f)]
        box(ctx, p.x - SIDE / 2 + l, p.y - SIDE / 2 + dn, SIDE - l - rt, SIDE - up - dn, on ? BEDS[this.beds[i]] : '#D8D2E6', { r: 3 })
        if (v === 1) label(ctx, '★', p.x, p.y, 27, { angle: a, fill: bad.has(i) ? '#FF4F5F' : C.yellow })
        if (v === 2) { circle(ctx, p.x, p.y, 5); ctx.fillStyle = 'rgba(36,33,59,0.5)'; ctx.fill() }
      })
      label(ctx, `${stars(me)} of ${N} stars · them ${stars(this.p[1 - pl])}`, t.x, t.y, 18, { angle: a })
    }
  }
}
