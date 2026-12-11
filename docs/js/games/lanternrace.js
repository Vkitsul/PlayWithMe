// Lantern Race: both players get the same row of unlit lanterns. Tapping a lantern switches it and its four
// neighbours. Light all of yours first, three puzzles in a row, to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { press } from './lanterns.js'

export const N = 5, PUZZLES = 3

/** A puzzle: lanterns lit by a set of switches from all lit, so it can always be solved. Never already solved. */
export function puzzle(random = Math.random) {
  for (;;) {
    const lit = Array(N * N).fill(true), taps = new Set()
    while (taps.size < 5 + Math.floor(random() * 3)) taps.add(Math.floor(random() * N * N))
    for (const i of taps) press(lit, i)
    if (!lit.every(Boolean)) return lit
  }
}

export class LanternRace extends Scene {
  get hint() { return 'Tap a lantern to switch it and its neighbours · light them all · three puzzles, first one done wins' }

  build() {
    this.puzzles = Array.from({ length: PUZZLES }, () => puzzle())
    this.p = PLAYERS.map(() => ({ k: 0, lit: [...this.puzzles[0]], taps: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  get cell() { return Math.min((this.W - 40) / N, (this.H - 150) / N, 66) }
  sq(i) { const c = this.cell; return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * c, y: 80 + (N - 1 - Math.floor(i / N)) * c + c / 2 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.k >= PUZZLES) return
    const l = this.lp(x, y, pl), c = this.cell
    const i = me.lit.findIndex((_, j) => Math.abs(this.sq(j).x - l.x) < c / 2 && Math.abs(this.sq(j).y - l.y) < c / 2)
    if (i < 0) return
    press(me.lit, i)
    me.taps++
    sfx('tick')
    buzz(4)
    if (!me.lit.every(Boolean)) return
    me.k++
    sfx(me.k >= PUZZLES ? 'cheer' : 'pop')
    if (me.k >= PUZZLES) return this.over || this.finish(pl)
    me.lit = [...this.puzzles[me.k]]
    me.taps = 0
    this.pop('Lit!', { players: [pl], size: 40, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const c = this.cell
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      if (me.k < PUZZLES) me.lit.forEach((on, i) => {
        const q = this.sq(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - c / 2 + 3, p.y - c / 2 + 3, c - 6, c - 6, on ? '#3B2F5C' : '#2A2440', { stroke: C.ink, line: 2, r: 10 })
        if (on) disc(ctx, p.x, p.y, c * 0.36, 'rgba(255,214,74,0.35)', 0, false)
        disc(ctx, p.x, p.y, c * 0.24, on ? '#FFD64A' : '#5A5270', 2.5)
      })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, me.k >= PUZZLES ? 'Done!' : `Puzzle ${me.k + 1} of ${PUZZLES} · ${me.taps} taps`, t.x, t.y, 17, { angle: a })
    }
  }
}
