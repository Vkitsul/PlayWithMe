// Sunbeam: the sun shines in from one side and the flower waits at the edge. Tap the little mirrors to turn them until the
// beam reaches the flower. The same gardens for both. First to light four flowers.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 5, HITS = [3, 4, 5, 6]
/** Seconds a mirror takes to turn, so that thinking beats tapping at random. */
const TURN = 0.35
const CELL = 54, MID = 208

/** Where the beam goes from [x, y, dx, dy], just outside the board. Mirrors: square → 1 for / and -1 for \ (y grows upwards). */
export function beam(mirrors, [x, y, dx, dy]) {
  const path = [[x, y]]
  let hits = 0
  for (;;) {
    x += dx
    y += dy
    path.push([x, y])
    if (x < 0 || y < 0 || x >= N || y >= N) return { path, hits, end: `${x},${y}` }
    const m = mirrors.get(y * N + x)
    if (m) ([dx, dy] = [dy * m, dx * m], hits++)
  }
}

/** A garden whose beam meets n different mirrors on its way to the flower, with every mirror turned at random. */
export function garden(n, random = Math.random) {
  for (;;) {
    const mirrors = new Map(), k = Math.floor(random() * N), sun = [[-1, k, 1, 0], [N, k, -1, 0], [k, N, 0, -1]][Math.floor(random() * 3)]
    while (mirrors.size < n + 4) mirrors.set(Math.floor(random() * N * N), random() < 0.5 ? 1 : -1)
    const b = beam(mirrors, sun), on = new Set(b.path.map(p => `${p}`))
    if (b.hits !== n || on.size !== b.path.length || b.end === `${sun[0]},${sun[1]}`) continue
    const start = new Map([...mirrors].map(([i, m]) => [i, random() < 0.5 ? m : -m]))
    if (beam(start, sun).end !== b.end) return { sun, flower: b.end.split(',').map(Number), start }
  }
}

export class Sunbeam extends Scene {
  get hint() { return 'Tap the mirrors to turn them, lead the sunbeam to the flower · first to light four' }

  build() {
    this.all = HITS.map(n => garden(n))
    this.p = PLAYERS.map(() => ({ k: 0, mirrors: new Map(this.all[0].start), lit: false, at: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL) + 2, r = Math.round((l.y - MID) / CELL) + 2, i = r * N + c, g = this.all[me.k]
    if (!this.live || this.over || me.lit || this.time - me.at < TURN || c < 0 || r < 0 || c >= N || r >= N || !me.mirrors.has(i)) return
    me.mirrors.set(i, -me.mirrors.get(i))
    me.at = this.time
    sfx('tick')
    buzz(4)
    if (beam(me.mirrors, g.sun).end !== `${g.flower}`) return
    me.lit = true
    sfx('cheer')
    if (me.k === HITS.length - 1) return this.finish(pl)
    this.after(0.6, () => Object.assign(me, { k: me.k + 1, mirrors: new Map(this.all[me.k + 1].start), lit: false }))
    this.pop('In bloom!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], at = ([x, y]) => this.sp(this.W / 2 + (x - 2) * CELL, MID + (y - 2) * CELL, pl)
      for (let i = 0; i < N * N; i++) { const p = at([i % N, Math.floor(i / N)]); box(ctx, p.x - 25, p.y - 25, 50, 50, me.mirrors.has(i) ? '#CDEBB8' : '#8CCB74', { stroke: '#4E8A45', line: 2.5, r: 8 }) }
      if (this.live || this.over) {
        const path = beam(me.mirrors, g.sun).path.map(at)
        for (const [w, col] of [[9, '#FFF3B0'], [4, '#FFC21A']]) path.slice(1).forEach((q, i) => seg(ctx, path[i].x, path[i].y, q.x, q.y, col, w))
        for (const [i, m] of me.mirrors) {
          const x = i % N, y = Math.floor(i / N), p = at([x - 0.33, y - 0.33 * m]), q = at([x + 0.33, y + 0.33 * m])
          seg(ctx, p.x, p.y, q.x, q.y, C.ink, 9)
          seg(ctx, p.x, p.y, q.x, q.y, '#BFE6F5', 4)
        }
        const s = at(g.sun), f = at(g.flower)
        disc(ctx, s.x, s.y, 16, '#FFC21A', 4, false)
        disc(ctx, f.x, f.y, 20, me.lit ? C.yellow : C.white, 4, false)
        for (let k = 0; k < 5; k++) { const t = (k * Math.PI) / 2.5 + a; disc(ctx, f.x + Math.sin(t) * 8, f.y - Math.cos(t) * 8, 6, '#FF5A8A', 2, false) }
        disc(ctx, f.x, f.y, 5, '#FFC21A', 2, false)
      }
      const t = this.sp(this.W / 2, 17, pl)
      label(ctx, `Flower ${me.k + 1} of ${HITS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
