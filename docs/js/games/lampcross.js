// Lamp Cross: sixteen lamps, and a switch for every row and every column. A switch turns its whole line round: lit lamps go
// out, dark ones light up. Get them all shining, then the next board comes. The same six boards for both. First through
// them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

export const N = 4, PRESSES = [2, 3, 3, 4, 4, 4]
const GAP = 62, SHIFT = 25, MID = 222

/** The lamps after switch k: 0 to 3 turn a row round, 4 to 7 a column. */
export const press = (lit, k) => lit.map((on, i) => (k === (k < N ? Math.floor(i / N) : N + (i % N)) ? !on : on))

/** A board that needs exactly `n` switches, at most four: turning the other lines round instead never takes fewer. */
export const board = (n, random = Math.random) => [...Array(2 * N).keys()].sort(() => random() - 0.5).slice(0, n).reduce(press, Array(N * N).fill(true))

export class LampCross extends Scene {
  get hint() { return 'Each switch turns a whole row or column round · light all the lamps · first through six boards' }

  build() {
    this.boards = PRESSES.map(n => board(n))
    this.p = PLAYERS.map(() => ({ n: 0, lit: this.boards[0], done: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  at(i) { return { x: this.W / 2 + SHIFT + ((i % N) - 1.5) * GAP, y: MID + (Math.floor(i / N) - 1.5) * GAP } }

  /** Row switches stand on the left, column switches below. */
  knob(k) { return k < N ? { x: this.W / 2 + SHIFT - 2.5 * GAP, y: this.at(k * N).y } : { x: this.at(k - N).x, y: MID - 2.5 * GAP } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = [...Array(2 * N).keys()].find(k => Math.hypot(this.knob(k).x - l.x, this.knob(k).y - l.y) < GAP / 2)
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
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2 + SHIFT, MID, pl), s = GAP * N + 10
      box(ctx, m.x - s / 2, m.y - s / 2, s, s, '#3A3456', { stroke: C.ink, line: 5, r: 24 })
      me.lit.forEach((on, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        if (on) {
          circle(ctx, p.x, p.y, 29)
          ctx.fillStyle = 'rgba(255,216,74,0.3)'
          ctx.fill()
        }
        disc(ctx, p.x, p.y, 22, on ? '#FFD84A' : '#6A6488', 4, false)
        disc(ctx, p.x, p.y, 10, on ? '#FFF6C8' : '#57527A', 0, false)
      })
      for (let k = 0; k < 2 * N; k++) {
        const q = this.knob(k), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 22, p.y - 22, 44, 44, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 13 })
        label(ctx, k < N ? '↔' : '↕', p.x, p.y, 24, { angle: a })
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `Board ${Math.min(PRESSES.length, me.n + 1)} of ${PRESSES.length} · them ${Math.min(PRESSES.length, this.p[1 - pl].n + 1)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
