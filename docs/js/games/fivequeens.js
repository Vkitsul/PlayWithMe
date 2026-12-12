// Five Queens: put as many queens on the board as it has rows, so that none sees another along a row, a column or a slant.
// One is there already. Tap to put a queen or to take her off. The same boards for both. First to finish three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const SIZES = [5, 6, 7]
const SIZE = 288, MID = 212

export const sees = (a, b, n) => { const x = Math.abs((a % n) - (b % n)), y = Math.abs(Math.floor(a / n) - Math.floor(b / n)); return !x || !y || x === y }

/** All ways to place n queens, as lists of squares. */
export function layouts(n, set = []) {
  if (set.length === n) return [set]
  return Array.from({ length: n }, (_, c) => set.length * n + c).filter(i => !set.some(j => sees(i, j, n))).flatMap(i => layouts(n, [...set, i]))
}

export class FiveQueens extends Scene {
  get hint() { return 'One queen in every row, none may see another · tap to put or take · first to finish three boards' }

  build() {
    this.all = SIZES.map(n => { const ways = layouts(n), way = ways[Math.floor(Math.random() * ways.length)]; return { n, fixed: way[Math.floor(Math.random() * n)] } })
    this.p = PLAYERS.map(() => ({ k: 0, set: [this.all[0].fixed] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { n, fixed } = this.all[me.k], c = Math.floor(((l.x - this.W / 2) / SIZE + 0.5) * n), r = Math.floor(((l.y - MID) / SIZE + 0.5) * n), i = r * n + c
    if (!this.live || this.over || c < 0 || r < 0 || c >= n || r >= n || i === fixed) return
    const had = me.set.includes(i)
    me.set = had ? me.set.filter(j => j !== i) : [...me.set, i]
    sfx(had ? 'tick' : 'tap')
    buzz(5)
    if (me.set.length !== n || me.set.some((a, k) => me.set.some((b, j) => j > k && sees(a, b, n)))) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    me.k++
    me.set = [this.all[me.k].fixed]
    this.pop('Peace!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { n, fixed } = this.all[me.k], m = this.sp(this.W / 2, MID, pl), s = SIZE / n
      box(ctx, m.x - SIZE / 2 - 6, m.y - SIZE / 2 - 6, SIZE + 12, SIZE + 12, C.ink, { r: 12 })
      for (let i = 0; i < n * n; i++) {
        const p = this.sp(this.W / 2 + ((i % n) + 0.5) * s - SIZE / 2, MID + (Math.floor(i / n) + 0.5) * s - SIZE / 2, pl)
        box(ctx, p.x - s / 2, p.y - s / 2, s, s, ((i % n) + Math.floor(i / n)) % 2 ? '#B98A5E' : '#F3DDB3', { r: 3 })
        if (!(this.live || this.over) || !me.set.includes(i)) continue
        const angry = me.set.some(j => j !== i && sees(i, j, n))
        disc(ctx, p.x, p.y, s * 0.36, angry ? '#E0364F' : i === fixed ? '#8A8FA3' : PLAYER_COLOR[pl], 4)
        label(ctx, '♛', p.x, p.y, s * 0.46, { angle: a })
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `Board ${me.k + 1} of ${SIZES.length}, ${me.set.length} of ${n} queens · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
