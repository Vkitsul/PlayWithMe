// Lasca (rules in rules/lasca.js): draughts where jumped pieces are carried under the jumping column.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/lasca.js'

const { N, dark } = rules

export class Lasca extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Diagonally forward, jumps are compulsory · a jump takes the top piece prisoner · no move and you lose' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 280) / N, 64)
    this.r = this.cell * 0.38
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 3) * this.cell, y: this.midY + (3 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'courtyard')
    const k = this.cell, a = this.spot(N * (N - 1))
    box(ctx, a.x - k / 2 - 10, a.y - k / 2 - 10, N * k + 20, N * k + 20, '#7A4A26', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 2, dark(i) ? '#B97A4A' : '#F2D9AE', { r: 4 })
    }
  }

  /** A column: up to four discs stacked, the top one with a face, an officer wearing a star. */
  piece(ctx, x, y, col) {
    const shown = col.slice(0, 4).reverse(), h = this.r * 0.32
    shown.forEach((p, k) => disc(ctx, x, y - k * h + (shown.length - 1) * h * 0.5, this.r, PLAYER_COLOR[p.pl], 3))
    const topY = y - (shown.length - 1) * h * 0.5
    if (col[0].up) label(ctx, '★', x, topY, this.r * 1.1, { fill: C.yellow })
    if (col.length > 4) label(ctx, `${col.length}`, x + this.r, topY - this.r, 14, { fill: C.white })
  }

  turnText() { return this.s.chain !== null ? 'Keep jumping' : super.turnText() }
  status(pl) { return `${this.s.board.filter(c => c && c !== -1 && c.pl === pl).length} columns` }
}
