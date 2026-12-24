// Hidden Snake: a snake lies on the board, one square wide. Its head and the tip of its tail are known, and the numbers say how many
// squares of each row and column it covers. It never touches itself, except at a corner. Draw it from head to tail. The same snake
// for both; first to find it.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { N, SIDE, X, Y, counts, edges, spot } from './fleetcount.js'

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

  at(i) { return spot(i) }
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
      for (let i = 0; i < N * N; i++) { const p = at(i); box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, (i + Math.floor(i / N)) % 2 ? '#E6CB92' : '#F1DDAF', { r: 7 }) }
      if (!on) continue
      for (const [w, col] of [[32, C.ink], [24, PLAYER_COLOR[pl]]]) me.way.slice(1).forEach((i, k) => { const p = at(me.way[k]), q = at(i); seg(ctx, p.x, p.y, q.x, q.y, col, w) })
      const z = at(tail), h = at(head), up = pl ? 1 : -1
      // Pale belly bands along the back; the newest piece swells as it grows on.
      me.way.slice(1).forEach((i, k) => { const p = at(me.way[k]), q = at(i); for (const f of [0.5, 1]) disc(ctx, p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, f < 1 ? 5 : 7, 'rgba(255,255,255,0.42)', 0, false) })
      // A tail with a rattle to reach, and a head that looks the way it came from, its tongue flicking out.
      for (let k = 0; k < 3; k++) disc(ctx, z.x + Math.sin(this.time * 9 + k) * 1.5, z.y - up * (k * 7 - 7), 11 - k * 2.5, k % 2 ? C.yellow : PLAYER_COLOR[pl], 3.5, false)
      const nx = me.way[1] === undefined ? h : at(me.way[1]), face = nx === h ? (pl ? Math.PI : 0) : Math.atan2(h.x - nx.x, nx.y - h.y)
      ctx.save()
      ctx.translate(h.x, h.y)
      ctx.rotate(face)
      if (Math.sin(this.time * 4) > 0.3) { seg(ctx, 0, -16, 0, -26, '#FF4F6B', 3); for (const e of [-1, 1]) seg(ctx, 0, -26, e * 4, -31, '#FF4F6B', 3) }
      ctx.beginPath()
      ctx.ellipse(0, -2, 17, 20, 0, 0, Math.PI * 2)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const e of [-1, 1]) { disc(ctx, e * 8, -6, 5.5, C.white, 2, false); disc(ctx, e * 8, -7.5, 2.4, C.ink, 0, false); disc(ctx, e * 3, -17, 1.3, C.ink, 0, false) }
      ctx.restore()
      edges(this, ctx, pl, want, now)
      const len = w => new Set([...w, tail]).size
      label(ctx, `${len(me.way)} of ${long} squares · them ${len(this.p[1 - pl].way)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
