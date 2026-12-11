// Three Musketeers (rules in rules/musketeers.js): three musketeers against twenty-two guards on a 5 by 5 board.

import { C, PLAYER_COLOR, blob, box, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/musketeers.js'

const { N } = rules

export class Musketeers extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get oneTap() { return true }
  get hint() { return 'Musketeers must step onto a guard and take it · guards step to an empty square · guards win by lining up all three musketeers' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 260) / N, 72)
    this.r = this.cell * 0.3
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const k = this.cell, s = N * k + 16
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#C9B48A', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, (i % 2) ? '#E9D9B4' : '#DCC89C', { r: 10 })
    }
  }

  piece(ctx, x, y, v, i) {
    if (v !== this.s.musk) return disc(ctx, x, y, this.r * 0.85, PLAYER_COLOR[v], 2.5)
    // A musketeer: bigger, with a feathered hat.
    blob(ctx, x, y, this.r * 1.3, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
    const up = v ? 1 : -1
    box(ctx, x - this.r * 1.1, y + up * this.r * 1.05 - 3, this.r * 2.2, 6, C.ink, { r: 3 })
    disc(ctx, x, y + up * this.r * 1.2, this.r * 0.55, '#3B3950', 2)
    disc(ctx, x + this.r * 0.5, y + up * this.r * 1.5, this.r * 0.25, C.white, 2)
  }

  played(m) {
    const p = this.spot(m.to)
    if (this.s.board[m.to] === this.s.musk) this.puff(p.x, p.y, C.white, 12, 6)
  }

  status(pl) { return pl === this.s.musk ? 'Musketeers · always take a guard' : `Guards · ${this.s.board.filter(v => v === pl).length} left` }
}
