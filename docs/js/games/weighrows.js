// Weigh the Rows: the five columns weigh one to five, and so do the rows. Shade squares so that the weights in every row and column add up
// to the number beside it. The same boards for both; first through three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const N = 5, BOARDS = 3
const CELL = 48, MID = 196, ALL = [...Array(N * N).keys()], FIVE = [...Array(N).keys()]

/** What the shaded squares weigh: in a row each counts its column, in a column its row. Row 0 is the one nearest the player. */
export const weigh = on => ({ rows: FIVE.map(r => FIVE.reduce((s, c) => s + (on[r * N + c] ? c + 1 : 0), 0)), cols: FIVE.map(c => FIVE.reduce((s, r) => s + (on[r * N + c] ? r + 1 : 0), 0)) })

/** How many boards have these sums, two at most. */
export function ways({ rows, cols }) {
  const sets = rows.map(w => [...Array(1 << N).keys()].filter(m => FIVE.reduce((s, c) => s + (m & (1 << c) ? c + 1 : 0), 0) === w)), left = [...cols]
  let n = 0
  const go = r => {
    if (n > 1) return
    if (r < 0) { n += left.every(v => v === 0); return }
    for (const m of sets[r]) {
      for (const c of FIVE) if (m & (1 << c)) left[c] -= r + 1
      if (left.every(v => v >= 0)) go(r - 1)
      for (const c of FIVE) if (m & (1 << c)) left[c] += r + 1
    }
  }
  go(N - 1)
  return n
}

export function makeScales(random = Math.random) {
  for (;;) {
    const want = weigh(ALL.map(() => random() < 0.52))
    // An empty or a full line gives too much away.
    if ([...want.rows, ...want.cols].every(v => v > 0 && v < 15) && ways(want) === 1) return want
  }
}

export class WeighRows extends Scene {
  get hint() { return 'Small numbers are the weights · shade squares until every row and column weighs its big number · first through three' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeScales())
    this.p = PLAYERS.map(() => ({ k: 0, on: Array(N * N).fill(false), dots: new Set() }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2) * CELL, y: MID + (Math.floor(i / N) - 2) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    if (me.on[i]) { me.on[i] = false; me.dots.add(i) } else if (!me.dots.delete(i)) me.on[i] = true
    sfx(me.on[i] ? 'tap' : 'tick')
    buzz(5)
    const have = weigh(me.on), want = this.all[me.k]
    if (`${have.rows}|${have.cols}` !== `${want.rows}|${want.cols}`) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.on = Array(N * N).fill(false)
    me.dots.clear()
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const tint = (have, want) => (have === want ? '#8FE0A8' : have > want ? '#FF7A85' : C.white), half = (N * CELL) / 2
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = this.all[me.k], have = weigh(me.on), m = this.sp(this.W / 2, MID, pl), put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }
      box(ctx, m.x - half - 5, m.y - half - 5, half * 2 + 10, half * 2 + 10, '#7A5236', { stroke: C.ink, line: 5, r: 10 })
      for (const i of ALL) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - CELL / 2 + 1.5, p.y - CELL / 2 + 1.5, CELL - 3, CELL - 3, me.on[i] ? '#3E4A86' : '#FFF3D6', { stroke: C.ink, line: 2.5, r: 7 })
        if (me.dots.has(i)) disc(ctx, p.x, p.y, 4, '#B09A78', 0, false)
      }
      if (this.live || this.over) for (const k of FIVE) {
        put(`${k + 1}`, this.cell(k * N).x - 40, this.cell(k * N).y, 15, { fill: '#FFE3A1' })
        put(`${k + 1}`, this.cell(k).x, MID - half - 17, 15, { fill: '#FFE3A1' })
        put(`${want.rows[k]}`, this.cell(k * N).x + 4 * CELL + 43, this.cell(k * N).y, 23, { fill: tint(have.rows[k], want.rows[k]) })
        put(`${want.cols[k]}`, this.cell(k).x, MID + half + 22, 23, { fill: tint(have.cols[k], want.cols[k]) })
      }
      put(`Board ${me.k + 1} of ${BOARDS} · them ${this.p[1 - pl].k + 1}`, this.W / 2, 26, 16)
    }
  }
}
