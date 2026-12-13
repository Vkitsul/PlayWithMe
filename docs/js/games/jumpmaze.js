// Jump Maze, after the number mazes of old puzzle books: the number under your feet says how many squares you jump, up, down, left or
// right. Get to the star. Tap a square you came by to go back to it. Three boards, the same for both; first through them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const SIZES = [4, 5, 6]
const MID = 218

export const jumps = (grid, n, i) => [[0, 1], [0, -1], [1, 0], [-1, 0]].flatMap(([dr, dc]) => { const r = Math.floor(i / n) + dr * grid[i], c = (i % n) + dc * grid[i]; return r < 0 || c < 0 || r >= n || c >= n ? [] : [r * n + c] })

/** The fewest jumps from the first square to the last, or Infinity. */
export function fewest(grid, n) {
  const far = new Map([[0, 0]])
  for (const [i, d] of far) for (const j of jumps(grid, n, i)) if (!far.has(j)) far.set(j, d + 1)
  return far.get(n * n - 1) ?? Infinity
}

export function makeBoard(n, random = Math.random) {
  for (;;) {
    const grid = Array.from({ length: n * n }, () => 1 + Math.floor(random() * (n - 1))), d = fewest(grid, n)
    if (d > n && d < n + 5) return grid
  }
}

export class JumpMaze extends Scene {
  get hint() { return 'The number you stand on is how far you jump, straight on · tap where you were to go back · first through three boards' }

  build() {
    this.all = SIZES.map(n => makeBoard(n))
    this.p = PLAYERS.map(() => ({ k: 0, way: [0], t: -9 }))
  }

  side(n) { return 300 / n }
  at(i, n) { return { x: this.W / 2 + ((i % n) - (n - 1) / 2) * this.side(n), y: MID + (Math.floor(i / n) - (n - 1) / 2) * this.side(n) } }

  drawStatic(ctx) { this.ground(ctx, 'candy') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], n = SIZES[me.k], grid = this.all[me.k], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const i = grid.findIndex((_, k) => Math.max(Math.abs(this.at(k, n).x - l.x), Math.abs(this.at(k, n).y - l.y)) < this.side(n) / 2), was = me.way.indexOf(i), here = me.way.at(-1)
    if (i < 0 || i === here) return
    if (jumps(grid, n, here).includes(i)) me.way.push(i)
    else if (was >= 0) me.way.length = was + 1
    else return buzz(15)
    me.t = this.time
    me.from = here
    sfx(was >= 0 ? 'tick' : 'tap')
    buzz(5)
    if (i !== n * n - 1) return
    sfx('cheer')
    if (me.k + 1 === SIZES.length) return this.finish(pl)
    this.pop('There!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.2 })
    Object.assign(me, { k: me.k + 1, way: [0], t: -9 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], n = SIZES[me.k], s = this.side(n), grid = this.all[me.k], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 34, pl), on = this.live || this.over, can = on ? jumps(grid, n, me.way.at(-1)) : []
      box(ctx, m.x - 157, m.y - 157, 314, 314, '#7A5236', { stroke: C.ink, line: 5, r: 16 })
      grid.forEach((v, i) => {
        const q = this.at(i, n), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - s / 2 + 2, p.y - s / 2 + 2, s - 4, s - 4, can.includes(i) ? '#FFE27A' : me.way.includes(i) ? '#E7D3F5' : C.cream, { r: 9 })
        if (on) label(ctx, i === n * n - 1 ? '★' : `${v}`, p.x, p.y, s * 0.46, { angle: a, fill: i === n * n - 1 ? C.yellow : C.white })
      })
      me.way.slice(1).forEach((j, k) => { const g = this.at(me.way[k], n), h = this.at(j, n), p = this.sp(g.x, g.y, pl), q = this.sp(h.x, h.y, pl); seg(ctx, p.x, p.y, q.x, q.y, 'rgba(36,33,59,0.22)', 5) })
      // The blob sits in the lower corner of its square so the number stays in sight.
      const f = Math.min(1, (this.time - me.t) / 0.22), h = this.at(me.way.at(-1), n), g = f < 1 ? this.at(me.from, n) : h, u = { x: g.x + (h.x - g.x) * f, y: g.y + (h.y - g.y) * f }, b = this.sp(u.x - s * 0.24, u.y - s * 0.22 + Math.sin(f * Math.PI) * 26, pl)
      blob(ctx, b.x, b.y, s * 0.2, PLAYER_COLOR[pl], { angle: a })
      label(ctx, `Board ${me.k + 1} of ${SIZES.length} · ${me.way.length - 1} jumps · them on board ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
