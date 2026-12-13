// Ring Fence: one closed fence along the dots. A number says how many of its four sides the fence runs along. Drawn like the thread
// of Pearl Loop (games/pearlloop.js), whose loops it uses. The same field for both; first to close the fence.

import { PLAYERS } from '../engine.js'
import { C, box, disc, label } from '../draw.js'
import { N, PearlLoop, key, loop, oneLoop } from './pearlloop.js'

const M = N - 1

/** How many sides of every bed the fence runs along. */
export const sides = edges => Array.from({ length: M * M }, (_, i) => {
  const a = Math.floor(i / M) * N + (i % M)
  return [[a, a + 1], [a + N, a + N + 1], [a, a + N], [a + 1, a + N + 1]].filter(([u, v]) => edges.has(key(u, v))).length
})

export function makeField(random = Math.random) {
  for (;;) {
    const answer = loop(random)
    if (answer.size < 18) continue
    const clues = sides(answer).map(n => (random() < 0.68 ? n : null))
    if (clues.filter(n => n === 3).length > 1) return { answer, clues }
  }
}

export const closed = (clues, edges) => oneLoop(edges) && sides(edges).every((n, i) => clues[i] === null || clues[i] === n)

export class RingFence extends PearlLoop {
  get hint() { return 'Slide from dot to dot to build one closed fence · a number counts the sides of its square that have a fence' }

  build() {
    this.pz = makeField()
    this.p = PLAYERS.map(() => ({ edges: new Set(), id: null, last: null }))
  }

  right(edges) { return closed(this.pz.clues, edges) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  draw(ctx) {
    const { clues } = this.pz, good = g => sides(g).filter((n, i) => clues[i] === n).length
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), now = sides(me.edges), u = this.at(0), v = this.at(N * N - 1), m = this.sp((u.x + v.x) / 2, (u.y + v.y) / 2, pl), w = v.x - u.x + 44, t = this.sp(this.W / 2, 38, pl)
      box(ctx, m.x - w / 2, m.y - w / 2, w, w, '#B9E39A', { stroke: C.ink, line: 5, r: 18 })
      if (this.live || this.over) clues.forEach((n, i) => {
        if (n === null) return
        const q = this.at(Math.floor(i / M) * N + (i % M)), r = this.at(Math.floor(i / M) * N + (i % M) + N + 1), p = this.sp((q.x + r.x) / 2, (q.y + r.y) / 2, pl)
        label(ctx, `${n}`, p.x, p.y, 25, { angle: a, fill: now[i] === n ? '#3FA650' : now[i] > n ? '#E0453A' : C.ink, outline: C.white })
      })
      this.thread(ctx, pl)
      for (let i = 0; i < N * N; i++) { const q = this.at(i), p = this.sp(q.x, q.y, pl); disc(ctx, p.x, p.y, 6, '#8A5A34', 3, false) }
      label(ctx, `${good(me.edges)} of ${clues.filter(n => n !== null).length} numbers right · them ${good(this.p[1 - pl].edges)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
