// Fleet Count: six ships lie hidden in the sea: one of three squares, two of two and three of one. The numbers say how many squares of
// each row and column are ships, and no two ships touch, not even at a corner. The same sea for both; first to find the fleet.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const N = 6, FLEET = [3, 2, 2, 1, 1, 1]
export const SIDE = 47, X = 204, Y = 200

const near = (i, wide) => {
  const out = []
  for (let dr = -1; dr < 2; dr++) for (let dc = -1; dc < 2; dc++) {
    const r = Math.floor(i / N) + dr, c = (i % N) + dc
    if ((dr || dc) && (wide || !dr || !dc) && r >= 0 && c >= 0 && r < N && c < N) out.push(r * N + c)
  }
  return out
}

/** Six ships that keep apart: the set of their squares. */
export function makeFleet(random = Math.random) {
  for (;;) {
    const on = new Set(), shut = new Set()
    const ok = FLEET.every(len => {
      for (let k = 0; k < 60; k++) {
        const i = Math.floor(random() * N * N), across = random() < 0.5, end = across ? (i % N) + len : Math.floor(i / N) + len
        const ship = [...Array(len).keys()].map(j => i + j * (across ? 1 : N))
        if (end > N || ship.some(j => on.has(j) || shut.has(j))) continue
        for (const j of ship) { on.add(j); for (const n of near(j, true)) shut.add(n) }
        return true
      }
      return false
    })
    if (ok) return on
  }
}

export const counts = on => ({ rows: [...Array(N).keys()].map(r => [...on].filter(i => Math.floor(i / N) === r).length), cols: [...Array(N).keys()].map(c => [...on].filter(i => i % N === c).length) })

/** Local middle of square i. */
export const spot = i => ({ x: X + ((i % N) - (N - 1) / 2) * SIDE, y: Y + ((N - 1) / 2 - Math.floor(i / N)) * SIDE })

/** The numbers at the edge of the board: green when right, red when too many. */
export function edges(sc, ctx, pl, want, now) {
  for (const [list, mine, at] of [[want.rows, now.rows, k => ({ x: X - (N * SIDE) / 2 - 24, y: spot(k * N).y })], [want.cols, now.cols, k => ({ x: spot(k).x, y: Y + (N * SIDE) / 2 + 24 })]])
    list.forEach((v, k) => { const q = at(k), p = sc.sp(q.x, q.y, pl); label(ctx, `${v}`, p.x, p.y, 25, { angle: sc.angle(pl), fill: mine[k] === v ? '#9BE08A' : mine[k] > v ? '#FF8A7A' : C.white }) })
}

/** The lengths of the ships drawn, longest first, or null where two touch or one is bent. */
export function ships(on) {
  const left = new Set(on), out = []
  for (const i of on) {
    if (!left.delete(i)) continue
    const ship = [i]
    for (const j of ship) for (const n of near(j, true)) if (left.delete(n)) ship.push(n)
    if (new Set(ship.map(j => j % N)).size > 1 && new Set(ship.map(j => Math.floor(j / N))).size > 1) return null
    out.push(ship.length)
  }
  return out.sort((a, b) => b - a)
}

export const solved = (want, on) => `${ships(on)}` === `${FLEET}` && JSON.stringify(counts(on)) === JSON.stringify(want)

export class FleetCount extends Scene {
  get hint() { return 'Tap: ship · again: water · one ship of 3, two of 2, three of 1 · they never touch, not even at a corner' }

  build() {
    this.want = counts(makeFleet())
    this.p = PLAYERS.map(() => ({ on: new Set(), sea: new Set() }))
  }

  at(i) { return spot(i) }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = [...Array(N * N).keys()].findIndex(k => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0) return
    if (me.on.delete(i)) me.sea.add(i)
    else if (!me.sea.delete(i)) me.on.add(i)
    sfx(me.on.has(i) ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.want, me.on)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(X, Y, pl), now = counts(me.on), got = ships(me.on) ?? []
      box(ctx, m.x - (N * SIDE) / 2 - 6, m.y - (N * SIDE) / 2 - 6, N * SIDE + 12, N * SIDE + 12, '#2F6DB5', { stroke: C.ink, line: 5, r: 14 })
      for (let i = 0; i < N * N; i++) {
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, me.sea.has(i) ? '#5FA8E6' : '#8CCBF5', { r: 7 })
        if (me.sea.has(i)) { circle(ctx, p.x, p.y, 4); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill() }
      }
      // Hulls: neighbours in a ship are joined by a plank.
      for (const i of me.on) for (const j of [i + 1, i + N]) if (me.on.has(j) && (j !== i + 1 || j % N)) { const q = this.at(i), r = this.at(j), p = this.sp((q.x + r.x) / 2, (q.y + r.y) / 2, pl); box(ctx, p.x - 14, p.y - 14, 28, 28, '#4A4464', { r: 2 }) }
      for (const i of me.on) { const q = this.at(i), p = this.sp(q.x, q.y, pl); disc(ctx, p.x, p.y, 17, '#4A4464', 0, false); disc(ctx, p.x, p.y, 8, PLAYER_COLOR[pl], 0, false) }
      if (this.live || this.over) edges(this, ctx, pl, this.want, now)
      // The fleet; ships of the right length found so far are bright.
      const pool = [...got]
      FLEET.forEach((len, k) => {
        const found = pool.includes(len) && pool.splice(pool.indexOf(len), 1), q = this.sp([40, 104, 154, 198, 232, 266][k] + (len - 1) * 7 + 18, 28, pl)
        box(ctx, q.x - len * 8, q.y - 8, len * 16, 16, found ? '#9BE08A' : '#6E6791', { stroke: C.ink, line: 3, r: 8 })
      })
      const them = ships(this.p[1 - pl].on)?.length ?? 0, u = this.sp(336, 28, pl)
      label(ctx, `them ${them}`, u.x, u.y, 15, { angle: a })
    }
  }
}
