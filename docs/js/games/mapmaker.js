// Map Maker: colour the countries so that no two neighbours look alike, with three colours only. Tap a country to change its
// colour. The same maps for both. First to finish three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const N = 6, LANDS = [6, 8, 10]
const CELL = 48, MID = 216, PAINT = ['#FFD34D', '#4C9BFF', '#FF7FB0']

/** Pairs of countries with a common border. */
export function borders(map) {
  const out = new Set()
  map.forEach((v, i) => {
    for (const j of [(i + 1) % N ? i + 1 : -1, i + N]) if (map[j] !== undefined && map[j] !== v) out.add(`${Math.min(v, map[j])},${Math.max(v, map[j])}`)
  })
  return [...out].map(s => s.split(',').map(Number))
}

/** A way to colour n countries with three colours, or null. */
export function solve(n, pairs, paint = []) {
  if (paint.length === n) return paint
  for (let c = 0; c < 3; c++) {
    if (pairs.some(([a, b]) => b === paint.length && paint[a] === c)) continue
    const all = solve(n, pairs, [...paint, c])
    if (all) return all
  }
  return null
}

/** n countries grown over the grid, none of a single square, that three colours are enough for. */
export function atlas(n, random = Math.random) {
  for (;;) {
    const map = Array(N * N).fill(-1)
    for (let k = 0; k < n;) { const i = Math.floor(random() * N * N); if (map[i] < 0) map[i] = k++ }
    while (map.includes(-1)) {
      const i = Math.floor(random() * N * N), j = i + [1, -1, N, -N][Math.floor(random() * 4)]
      if (map[i] < 0 && map[j] >= 0 && (Math.abs(i - j) === N || Math.floor(i / N) === Math.floor(j / N))) map[i] = map[j]
    }
    const pairs = borders(map)
    if (pairs.length >= 1.6 * n && Array.from({ length: n }, (_, k) => map.filter(v => v === k).length).every(s => s > 1) && solve(n, pairs)) return map
  }
}

export class MapMaker extends Scene {
  get hint() { return 'Tap a country to colour it · neighbours must differ · first to finish three maps' }

  build() {
    this.all = LANDS.map(n => { const map = atlas(n); return { n, map, pairs: borders(map) } })
    this.p = PLAYERS.map(() => ({ k: 0, paint: Array(LANDS[0]).fill(-1) }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.floor((l.x - this.W / 2) / CELL + N / 2), r = Math.floor((l.y - MID) / CELL + N / 2)
    if (!this.live || this.over || c < 0 || r < 0 || c >= N || r >= N) return
    const { map, pairs } = this.all[me.k], v = map[r * N + c]
    me.paint[v] = (me.paint[v] + 1) % 3
    sfx('tap')
    buzz(5)
    if (me.paint.includes(-1) || pairs.some(([a, b]) => me.paint[a] === me.paint[b])) return
    sfx('cheer')
    if (me.k === LANDS.length - 1) return this.finish(pl)
    me.k++
    me.paint = Array(LANDS[me.k]).fill(-1)
    this.pop('Printed!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], { map } = this.all[me.k], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = N * CELL
      const at = (x, y) => this.sp(this.W / 2 + (x - N / 2) * CELL, MID + (y - N / 2) * CELL, pl)
      box(ctx, m.x - s / 2 - 5, m.y - s / 2 - 5, s + 10, s + 10, C.ink, { r: 6 })
      const lines = []
      for (let i = 0; i < N * N; i++) {
        const x = i % N, y = Math.floor(i / N), v = this.live || this.over ? me.paint[map[i]] : -1, p = at(x + 0.5, y + 0.5)
        ctx.fillStyle = v < 0 ? C.cream : PAINT[v]
        ctx.fillRect(p.x - CELL / 2 - 0.5, p.y - CELL / 2 - 0.5, CELL + 1, CELL + 1)
        for (const [j, q, r] of [[x < N - 1 ? i + 1 : -1, at(x + 1, y), at(x + 1, y + 1)], [i + N, at(x, y + 1), at(x + 1, y + 1)]])
          if (map[j] !== undefined && map[j] !== map[i]) lines.push([q, r, v >= 0 && v === me.paint[map[j]]])
      }
      if (this.live || this.over) for (const [q, r, clash] of lines.sort((u, w) => u[2] - w[2])) seg(ctx, q.x, q.y, r.x, r.y, clash ? '#E0364F' : C.ink, clash ? 8 : 5)
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, `Map ${me.k + 1} of ${LANDS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
