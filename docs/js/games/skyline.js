// Skyline, the puzzle of the skyscrapers: every row and column has one house of each height. The numbers at the edge tell how
// many houses you see from there, since a tall one hides the lower ones behind it. Tap a plot to build higher. The same
// streets for both. First to build three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const SIZES = [3, 4, 4]
const MID = 212, PAINT = ['#DCE6F2', '#8FD3FF', '#9BD37E', '#FFD34D', '#FF8A3D']

/** Houses to be seen along a street. */
export const seen = row => row.reduce(([n, top], h) => (h > top ? [n + 1, h] : [n, top]), [0, 0])[0]

/** All the cities of n by n: one house of each height in every row and column. */
const cities = n => {
  const out = [], go = b => {
    const i = b.length
    if (i === n * n) return out.push(b)
    for (let h = 1; h <= n; h++) if (!b.some((v, k) => v === h && (k % n === i % n || Math.floor(k / n) === Math.floor(i / n)))) go([...b, h])
  }
  go([])
  return out
}
const ALL = { 3: cities(3), 4: cities(4) }

/** What is seen of a city, from the left, the right, below and above. */
export function views(b, n) {
  const rows = [...Array(n).keys()].map(r => b.slice(r * n, r * n + n)), cols = rows.map((_, c) => rows.map(r => r[c]))
  return [rows.map(seen), rows.map(r => seen([...r].reverse())), cols.map(seen), cols.map(c => seen([...c].reverse()))]
}

/** A city that the views alone give away. */
export function street(n, random = Math.random) {
  for (;;) {
    const b = ALL[n][Math.floor(random() * ALL[n].length)], v = views(b, n), key = `${v}`
    if (ALL[n].filter(c => `${views(c, n)}` === key).length === 1) return { n, b, v }
  }
}

export class Skyline extends Scene {
  get hint() { return 'One of each height in every row and column · the edge tells how many houses you see from there · first to build three' }

  build() {
    this.all = SIZES.map(n => street(n))
    this.p = PLAYERS.map(() => ({ k: 0, b: Array(SIZES[0] ** 2).fill(0) }))
  }

  cell(n) { return n === 3 ? 74 : 60 }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], { n, b } = this.all[me.k], l = this.lp(x, y, pl), at = v => Math.round(v / this.cell(n) + (n - 1) / 2), c = at(l.x - this.W / 2), r = at(l.y - MID)
    if (!this.live || this.over || c < 0 || r < 0 || c >= n || r >= n) return
    me.b = me.b.map((h, i) => (i === r * n + c ? (h + 1) % (n + 1) : h))
    sfx('tap')
    buzz(4)
    if (`${me.b}` !== `${b}`) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, b: Array(SIZES[me.k + 1] ** 2).fill(0) })
    this.pop('What a view!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { n, v } = this.all[me.k], s = this.cell(n), at = (c, r) => this.sp(this.W / 2 + (c - (n - 1) / 2) * s, MID + (r - (n - 1) / 2) * s, pl)
      me.b.forEach((h, i) => {
        const p = at(i % n, Math.floor(i / n)), w = s / 2 - 3
        box(ctx, p.x - w, p.y - w, 2 * w, 2 * w, PAINT[h], { stroke: C.ink, line: 4, r: 8 })
        if (h) label(ctx, `${h}`, p.x, p.y, 32, { angle: a })
      })
      if (this.live || this.over) v.forEach((side, k) => side.forEach((num, i) => {
        const far = k % 2 ? n - 0.15 : -0.85, p = k < 2 ? at(far, i) : at(i, far)
        label(ctx, `${num}`, p.x, p.y, 23, { angle: a, fill: C.yellow })
      }))
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Street ${me.k + 1} of ${SIZES.length}, heights 1 to ${n} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
