// Hidden Snake: a snake lies on the board, one square wide. Its head and the tip of its tail are known, and the numbers say how many
// squares of each row and column it covers. It never touches itself, except at a corner. Draw it from head to tail. The same snake
// for both; first to find it.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { N, counts } from './fleetcount.js'

const SIDE = 47, X = 204, Y = 200

const near = i => [i % N ? i - 1 : -1, (i + 1) % N ? i + 1 : -1, i - N, i + N].filter(j => j >= 0 && j < N * N)

/** May the snake go on from its end to square i? It must not come beside an older part of itself. */
export const fits = (way, i) => near(way.at(-1)).includes(i) && !way.includes(i) && near(i).filter(j => way.includes(j)).length === 1

export function makeSnake(random = Math.random) {
  for (;;) {
    const way = [Math.floor(random() * N * N)]
    for (;;) {
      const next = near(way.at(-1)).filter(i => fits(way, i))
      if (!next.length) break
      way.push(next[Math.floor(random() * next.length)])
    }
    if (way.length > 12) return way
  }
}

export const solved = (pz, way) => way.at(-1) === pz.tail && JSON.stringify(counts(new Set(way))) === JSON.stringify(pz.want)

export class SnakeCount extends Scene {
  get hint() { return 'Draw the snake from head to tail · numbers count its squares in each row and column · it never lies beside itself' }

  build() {
    const way = makeSnake()
    this.pz = { head: way[0], tail: way.at(-1), want: counts(new Set(way)) }
    this.p = PLAYERS.map(() => ({ way: [this.pz.head], id: null }))
  }

  at(i) { return { x: X + ((i % N) - (N - 1) / 2) * SIDE, y: Y + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }
  cell(l) { return [...Array(N * N).keys()].findIndex(k => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE * 0.46) }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  go(pl, i) {
    const me = this.p[pl], was = me.way.indexOf(i)
    if (was >= 0) {
      if (was < me.way.length - 1) { me.way.length = was + 1; sfx('tick') }
      return
    }
    if (me.way.at(-1) === this.pz.tail || !fits(me.way, i)) return
    me.way.push(i)
    sfx('tap')
    buzz(4)
    if (!solved(this.pz, me.way)) return
    sfx('cheer')
    this.finish(pl)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.cell(this.lp(x, y, pl))
    if (!this.live || this.over || me.id !== null || i < 0) return
    me.id = id
    this.go(pl, i)
  }

  touchMove(id, x, y, pl) {
    if (this.p[pl].id !== id || this.over) return
    const i = this.cell(this.lp(x, y, pl))
    if (i >= 0) this.go(pl, i)
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    const on = this.live || this.over, { want, head, tail } = this.pz, long = want.rows.reduce((s, v) => s + v, 0)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(X, Y, pl), now = counts(new Set([...me.way, tail])), t = this.sp(this.W / 2, 32, pl), at = i => { const q = this.at(i); return this.sp(q.x, q.y, pl) }
      box(ctx, m.x - (N * SIDE) / 2 - 6, m.y - (N * SIDE) / 2 - 6, N * SIDE + 12, N * SIDE + 12, '#7A5236', { stroke: C.ink, line: 5, r: 14 })
      for (let i = 0; i < N * N; i++) { const p = at(i); box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, '#EBD3A2', { r: 7 }) }
      if (!on) continue
      for (const [w, col] of [[30, C.ink], [22, PLAYER_COLOR[pl]]]) me.way.slice(1).forEach((i, k) => { const p = at(me.way[k]), q = at(i); seg(ctx, p.x, p.y, q.x, q.y, col, w) })
      const z = at(tail), h = at(head), up = pl ? 1 : -1
      disc(ctx, z.x, z.y, 10, PLAYER_COLOR[pl], 4)
      disc(ctx, h.x, h.y, 18, PLAYER_COLOR[pl], 4)
      for (const k of [-1, 1]) { disc(ctx, h.x + k * 7, h.y + up * 4, 5, C.white, 2, false); disc(ctx, h.x + k * 7, h.y + up * 4, 2, C.ink, 0, false) }
      for (const [list, mine, place] of [[want.rows, now.rows, k => ({ x: X - (N * SIDE) / 2 - 24, y: this.at(k * N).y })], [want.cols, now.cols, k => ({ x: this.at(k).x, y: Y + (N * SIDE) / 2 + 24 })]])
        list.forEach((v, k) => { const q = place(k), p = this.sp(q.x, q.y, pl); label(ctx, `${v}`, p.x, p.y, 25, { angle: a, fill: mine[k] === v ? '#9BE08A' : mine[k] > v ? '#FF8A7A' : C.white }) })
      const len = w => new Set([...w, tail]).size
      label(ctx, `${len(me.way)} of ${long} squares · them ${len(this.p[1 - pl].way)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
