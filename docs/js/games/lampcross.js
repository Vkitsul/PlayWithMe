// Lamp Cross: nine lamps. Tap one and it switches together with the lamps beside, above and below it. Get all nine
// shining, then the next board comes. The same six boards for both, each a little more tangled. First through them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const N = 3, PRESSES = [2, 3, 3, 4, 4, 5]
const GAP = 88

/** The lamps after pressing lamp i. */
export const press = (lit, i) => lit.map((on, j) => (Math.abs((i % N) - (j % N)) + Math.abs(Math.floor(i / N) - Math.floor(j / N)) <= 1 ? !on : on))

/** A board that needs exactly `n` presses: on a 3 by 3 board every set of presses gives a different picture. */
export const board = (n, random = Math.random) => [...Array(N * N).keys()].sort(() => random() - 0.5).slice(0, n).reduce(press, Array(N * N).fill(true))

export class LampCross extends Scene {
  get hint() { return 'A lamp switches its neighbours too · light all nine · first through six boards' }

  build() {
    this.boards = PRESSES.map(n => board(n))
    this.p = PLAYERS.map(() => ({ n: 0, lit: this.boards[0], done: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  at(i) { return { x: this.W / 2 + ((i % N) - 1) * GAP, y: 205 + (Math.floor(i / N) - 1) * GAP } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = [...Array(N * N).keys()].find(i => Math.hypot(this.at(i).x - l.x, this.at(i).y - l.y) < GAP / 2)
    if (!this.live || this.over || i === undefined || this.time - me.done < 0.6) return
    me.lit = press(me.lit, i)
    sfx('tick')
    buzz(5)
    if (!me.lit.every(Boolean)) return
    me.n++
    me.done = this.time
    sfx('cheer')
    if (me.n === PRESSES.length) return this.finish(pl)
    this.pop('All lit!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.2 })
    this.after(0.6, () => (me.lit = this.boards[me.n]))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, 205, pl), s = GAP * N + 14
      box(ctx, m.x - s / 2, m.y - s / 2, s, s, '#3A3456', { stroke: C.ink, line: 5, r: 24 })
      me.lit.forEach((on, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        if (on) {
          circle(ctx, p.x, p.y, 41)
          ctx.fillStyle = 'rgba(255,216,74,0.3)'
          ctx.fill()
        }
        disc(ctx, p.x, p.y, 31, on ? '#FFD84A' : '#6A6488', 4, false)
        disc(ctx, p.x, p.y, 14, on ? '#FFF6C8' : '#57527A', 0, false)
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `Board ${Math.min(PRESSES.length, me.n + 1)} of ${PRESSES.length} · them ${Math.min(PRESSES.length, this.p[1 - pl].n + 1)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
