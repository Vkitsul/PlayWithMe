// Number Bricks: every brick carries the sum of the two below it. Some numbers are missing; find the one for the yellow
// brick. The same walls for both. First to finish four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

/** Bricks at the foot of each wall, and how many are missing. */
export const WALLS = [[3, 3], [4, 4], [4, 5], [5, 6]], FREEZE = 2
const WIDE = 66, HIGH = 42, FOOT = 152

/** The rows above a first one. */
export const rise = row => (row.length > 1 ? [row, ...rise(row.slice(1).map((v, i) => v + row[i]))] : [row])

/** What brick [r, i] must be, if two of the three it belongs with are known; otherwise null. */
export function deduce(rows, known, r, i) {
  const at = (q, k) => (known.has(`${q},${k}`) ? rows[q][k] : null), sum = (a, b) => (a === null || b === null ? null : a + b), less = (a, b) => (a === null || b === null ? null : a - b)
  return (r > 0 ? sum(at(r - 1, i), at(r - 1, i + 1)) : null) ?? (i > 0 ? less(at(r + 1, i - 1), at(r, i - 1)) : null) ?? (rows[r + 1]?.length > i ? less(at(r + 1, i), at(r, i + 1)) : null)
}

/** A wall with the missing bricks in an order in which each can be worked out, and four numbers for each. */
export function wall([n, gone], random = Math.random) {
  for (;;) {
    const rows = rise(Array.from({ length: n }, () => 1 + Math.floor(random() * (n > 4 ? 6 : 9)))), known = new Set(rows.flatMap((row, r) => row.map((_, i) => `${r},${i}`))), out = []
    for (let k = 0; k < 60 && out.length < gone; k++) {
      const key = [...known][Math.floor(random() * known.size)], [r, i] = key.split(',').map(Number)
      known.delete(key)
      if (deduce(rows, known, r, i) === null) known.add(key)
      else out.unshift(key)
    }
    if (out.length < gone) continue
    const offer = out.map(key => {
      const [r, i] = key.split(','), v = rows[r][i], near = [v + 1, v - 1, v + 2, v - 2, v + 10, v + 3].filter(w => w > 0).map(w => [random(), w]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(w => w[1])
      return [v, ...near].sort((a, b) => a - b)
    })
    return { rows, out, offer }
  }
}

export class NumberBricks extends Scene {
  get hint() { return 'Each brick is the sum of the two below it · which number belongs on the yellow one? · first to finish four walls' }

  build() {
    this.all = WALLS.map(w => wall(w))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, wrong: -9, at: -1 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k], i = Math.round((l.x - this.W / 2) / 88 + 1.5)
    if (!this.live || this.over || this.time - me.wrong < FREEZE || i < 0 || i > 3 || l.y < 50 || l.y > 112) return
    const [r, c] = g.out[me.n].split(',')
    if (g.offer[me.n][i] !== g.rows[r][c]) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    sfx('tap')
    buzz(6)
    if (++me.n < g.out.length) return
    sfx('cheer')
    if (me.k === WALLS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, n: 0 })
    this.pop('Well built!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, wrong = this.time - me.wrong < FREEZE, left = g.out.slice(me.n)
      g.rows.forEach((row, r) => row.forEach((v, i) => {
        const p = this.sp(this.W / 2 + (i - (row.length - 1) / 2) * WIDE, FOOT + r * HIGH, pl), k = left.indexOf(`${r},${i}`), was = g.out.slice(0, me.n).includes(`${r},${i}`)
        box(ctx, p.x - WIDE / 2 + 1, p.y - HIGH / 2 + 1, WIDE - 2, HIGH - 2, k === 0 ? C.yellow : k > 0 ? '#A7A3B8' : was ? '#9BD37E' : '#E9B872', { stroke: C.ink, line: 4, r: 7 })
        if (on) label(ctx, k < 0 ? `${v}` : k ? '' : '?', p.x, p.y, 24, { angle: a })
      }))
      if (on) g.offer[me.n]?.forEach((v, i) => {
        const p = this.sp(this.W / 2 + (i - 1.5) * 88, 81, pl)
        box(ctx, p.x - 39, p.y - 24, 78, 48, wrong ? (me.at === i ? '#FFB3A7' : '#C9C6D6') : C.white, { stroke: C.ink, line: 4, r: 14 })
        label(ctx, `${v}`, p.x, p.y, 26, { angle: a })
      })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Wall ${me.k + 1} of ${WALLS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
