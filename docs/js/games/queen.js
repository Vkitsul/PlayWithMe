// Corner the Queen (rules in rules/queen.js): move the shared queen left, down or diagonally down-left. Whoever
// puts her on the star wins.

import { C, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/queen.js'

const { N } = rules

export class CornerTheQueen extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get oneTap() { return false }
  get reach() { return this.cell * 0.6 }
  get hint() { return 'Move the queen toward the star, straight or diagonally · land on it to win' }

  setup() {
    this.cell = Math.min(this.W - 24, this.field.h - 250) / N
    this.r = this.cell * 0.4
  }

  /** Row 0 is the bottom of the screen, column 0 the left: the star corner is bottom left. */
  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 10, a.y - k / 2 - 10, N * k + 20, N * k + 20, '#7A4A2A', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      ctx.fillStyle = (Math.floor(i / N) + (i % N)) % 2 ? '#F7E3BC' : '#C99A62'
      ctx.fillRect(p.x - k / 2, p.y - k / 2, k, k)
    }
    const z = this.spot(0)
    label(ctx, '★', z.x, z.y, k * 0.9, { fill: C.yellow })
  }

  piece(ctx, x, y) {
    disc(ctx, x, y, this.r, '#B98CFF', 3)
    label(ctx, '👑', x, y - 2, this.r * 1.1, { outline: null })
  }

  turnText() { return this.pick === null ? 'Tap the queen' : 'Tap where she goes' }
}
