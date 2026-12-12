// Number Trail: sixteen squares, one trail from 1 to 16 that goes from neighbour to neighbour. Only a few numbers are shown.
// Drag from the 1, or tap square by square; go back to undo. The same trails for both. First to finish three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const N = 4, GAPS = [3, 5, 7]
const CELL = 70, MID = 208

export const next = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1

/** A trail over the whole board, as the list of its squares. */
export function trail(random = Math.random) {
  const go = path => {
    if (path.length === N * N) return path
    const all = [...Array(N * N).keys()].filter(i => !path.includes(i) && next(i, path.at(-1))).map(i => [random(), i]).sort((a, b) => a[0] - b[0])
    for (const [, i] of all) { const done = go([...path, i]); if (done) return done }
    return null
  }
  for (;;) { const path = go([Math.floor(random() * N * N)]); if (path) return path }
}

/** The numbers that are shown: the first, the last and one out of every `gap`. Square → number. */
export const given = (path, gap) => new Map(path.flatMap((i, k) => (k === 0 || k === path.length - 1 || k % gap === 0 ? [[i, k + 1]] : [])))

export class NumberTrail extends Scene {
  get hint() { return 'One trail through every square, in step with the numbers · drag or tap, go back to undo · first to finish three' }

  build() {
    this.all = GAPS.map(gap => { const path = trail(); return { start: path[0], given: given(path, gap) } })
    this.p = PLAYERS.map(() => ({ k: 0, path: [this.all[0].start], id: null }))
  }

  under(x, y, pl) {
    const l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL + 1.5), r = Math.round((l.y - MID) / CELL + 1.5)
    // Only well inside a square, so that a slanting drag does not catch its neighbour.
    return c < 0 || r < 0 || c >= N || r >= N || Math.hypot(l.x - this.W / 2 - (c - 1.5) * CELL, l.y - MID - (r - 1.5) * CELL) > 31 ? -1 : r * N + c
  }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], i = this.under(x, y, pl), { given: shown } = this.all[me.k]
    if (me.id !== id || !this.live || this.over || i < 0 || i === me.path.at(-1)) return
    const at = me.path.indexOf(i)
    if (at >= 0) {
      me.path = me.path.slice(0, at + 1)
      return sfx('tick')
    }
    const n = me.path.length + 1
    // A number has to come at its own step, and no step may miss its number.
    if (!next(i, me.path.at(-1)) || (shown.get(i) ?? n) !== n || [...shown].some(([j, v]) => v === n && j !== i)) return
    me.path = [...me.path, i]
    sfx('tap')
    buzz(4)
    if (n < N * N) return
    sfx('cheer')
    if (me.k === GAPS.length - 1) return this.finish(pl)
    me.k++
    Object.assign(me, { path: [this.all[me.k].start], id: null })
    this.pop('Trail found!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { given: shown } = this.all[me.k], at = i => this.sp(this.W / 2 + ((i % N) - 1.5) * CELL, MID + (Math.floor(i / N) - 1.5) * CELL, pl)
      for (let i = 0; i < N * N; i++) { const p = at(i); box(ctx, p.x - 32, p.y - 32, 64, 64, me.path.includes(i) ? '#CDEBB8' : C.cream, { stroke: C.ink, line: 4, r: 14 }) }
      if (this.live || this.over) {
        me.path.slice(1).forEach((i, k) => { const p = at(me.path[k]), q = at(i); seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 12) })
        for (let i = 0; i < N * N; i++) {
          const p = at(i), k = me.path.indexOf(i)
          if (shown.has(i)) label(ctx, `${shown.get(i)}`, p.x, p.y, 30, { angle: a, fill: C.yellow })
          else if (k >= 0) label(ctx, `${k + 1}`, p.x, p.y, 21, { angle: a })
        }
      }
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `Trail ${me.k + 1} of ${GAPS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
