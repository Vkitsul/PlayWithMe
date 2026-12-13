// Fish Tanks: glass tanks of all shapes fill the board. In each the water stands at one level, and the numbers count the wet squares in
// every row and column. Tap a square to fill its tank up to there, tap the top of the water to let it sink. The same for both; first
// through three boards.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const N = 6, TANKS = [7, 8, 9]
const CELL = 43, MID = 192, ALL = [...Array(N * N).keys()]
export const row = i => Math.floor(i / N)
export const next = i => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter(j => j >= 0 && j < N * N)

/** The board cut into k joined patches: the number of the patch of every square. Row 0 is the bottom. */
export function patches(k, random = Math.random, seeds = [...ALL].sort(() => random() - 0.5).slice(0, k)) {
  const of = Array(N * N).fill(-1), edge = []
  seeds.forEach((i, p) => { of[i] = p; edge.push(i) })
  while (edge.length) {
    const e = Math.floor(random() * edge.length), free = next(edge[e]).filter(j => of[j] < 0)
    if (!free.length) { edge.splice(e, 1); continue }
    const j = free[Math.floor(random() * free.length)]
    of[j] = of[edge[e]]
    edge.push(j)
  }
  return of
}

/** Wet squares for a level in each tank: the lowest row that stays dry. */
export const wet = (of, level) => ALL.map(i => row(i) < level[of[i]])
export const sums = water => ({ rows: ALL.slice(0, N).map(k => ALL.filter(i => row(i) === k && water[i]).length), cols: ALL.slice(0, N).map(k => ALL.filter(i => i % N === k && water[i]).length) })
/** The levels that make a difference in each tank, from dry to full. */
const levels = of => [...new Set(of)].sort((a, b) => a - b).map(p => { const rows = [...new Set(ALL.filter(i => of[i] === p).map(row))].sort((a, b) => a - b); return [rows[0], ...rows.map(r => r + 1)] })

/** How many ways fit the numbers, counted up to two. */
export function ways(of, want) {
  const all = levels(of), left = { rows: [...want.rows], cols: [...want.cols] }
  let n = 0
  const go = p => {
    if (n > 1) return
    if (p === all.length) { n += [...left.rows, ...left.cols].every(v => v === 0); return }
    for (const l of all[p]) {
      const on = ALL.filter(i => of[i] === p && row(i) < l)
      for (const i of on) { left.rows[row(i)]--; left.cols[i % N]-- }
      if ([...left.rows, ...left.cols].every(v => v >= 0)) go(p + 1)
      for (const i of on) { left.rows[row(i)]++; left.cols[i % N]++ }
    }
  }
  go(0)
  return n
}

export function makeTanks(k, random = Math.random) {
  for (;;) {
    const of = patches(k, random), level = levels(of).map(l => l[Math.floor(random() * l.length)]), want = sums(wet(of, level)), total = want.rows.reduce((s, v) => s + v, 0)
    if (total > 10 && total < 27 && ways(of, want) === 1) return { of, want }
  }
}

export const done = (g, level) => { const s = sums(wet(g.of, level)); return `${s.rows}|${s.cols}` === `${g.want.rows}|${g.want.cols}` }

export class FishTanks extends Scene {
  get hint() { return 'Tap to fill a tank up to there · tap the top of the water to lower it · the numbers count wet squares · first through three' }

  build() {
    this.all = TANKS.map(k => makeTanks(k))
    this.p = PLAYERS.map(() => ({ k: 0, level: Array(TANKS[0]).fill(0) }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  cell(i) { return { x: this.W / 2 + 14 + ((i % N) - 2.5) * CELL, y: MID + (row(i) - 2.5) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    const g = this.all[me.k], p = g.of[i], r = row(i)
    // The highest wet row of this tank goes dry again at a tap.
    const top = Math.max(-1, ...ALL.filter(j => g.of[j] === p && row(j) < me.level[p]).map(row))
    me.level[p] = r === top ? r : r + 1
    sfx(r === top ? 'tick' : 'splash')
    buzz(6)
    if (!done(g, me.level)) return
    if (me.k + 1 === TANKS.length) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.level = Array(TANKS[me.k]).fill(0)
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const on = this.live || this.over, tint = (have, want) => (have === want ? '#8FE0A8' : have > want ? '#FF7A85' : C.white)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], water = wet(g.of, me.level), have = sums(water), put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }
      const m = this.sp(this.W / 2 + 14, MID, pl), side = N * CELL
      box(ctx, m.x - side / 2 - 4, m.y - side / 2 - 4, side + 8, side + 8, '#EAF6FB', { stroke: C.ink, line: 5, r: 8 })
      if (on) {
        for (const i of ALL) {
          const q = this.cell(i), p = this.sp(q.x, q.y, pl), up = i + N
          if (water[i]) {
            box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, '#5DB6EE')
            // A light line where the water ends.
            if (up >= N * N || g.of[up] !== g.of[i] || !water[up]) { const u = this.sp(q.x - CELL / 2 + 3, q.y + CELL / 2 - 5, pl), v = this.sp(q.x + CELL / 2 - 3, q.y + CELL / 2 - 5, pl); seg(ctx, u.x, u.y, v.x, v.y, '#D8F2FF', 4) }
            if ((i * 7 + g.of[i]) % 5 === 0) put('🐟', q.x + Math.sin(this.time * 1.3 + i) * 5, q.y - 3, 20, { outline: null })
          }
        }
        for (const i of ALL) for (const [j, dx, dy] of [[i % N < N - 1 ? i + 1 : -1, 1, 0], [i + N < N * N ? i + N : -1, 0, 1]]) {
          if (j < 0) continue
          const q = this.cell(i), h = CELL / 2, same = g.of[i] === g.of[j], u = this.sp(q.x + dx * h - dy * h, q.y + dy * h - dx * h, pl), v = this.sp(q.x + dx * h + dy * h, q.y + dy * h + dx * h, pl)
          seg(ctx, u.x, u.y, v.x, v.y, same ? 'rgba(36,33,59,0.14)' : C.ink, same ? 1.5 : 4.5)
        }
        for (let k = 0; k < N; k++) {
          put(`${g.want.rows[k]}`, this.cell(k * N).x - 38, this.cell(k * N).y, 21, { fill: tint(have.rows[k], g.want.rows[k]) })
          put(`${g.want.cols[k]}`, this.cell(k).x, MID + side / 2 + 20, 21, { fill: tint(have.cols[k], g.want.cols[k]) })
        }
      }
      put(`Board ${me.k + 1} of ${TANKS.length} · them ${this.p[1 - pl].k + 1}`, this.W / 2, 28, 17)
    }
  }
}
