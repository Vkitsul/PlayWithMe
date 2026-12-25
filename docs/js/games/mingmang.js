// Ming Mang (rules in rules/mingmang.js): rook moves; trap enemy lines between two of yours to turn them.

import { C, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/mingmang.js'

const { N } = rules

export class MingMang extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get wears() { return 'bobble' }
  get hint() { return 'Move like a rook · trap their pieces between two of yours to turn them your color' }

  setup() {
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 270) / N, 56)
    this.r = this.cell * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, N * k + 16, N * k + 16, '#8A5230', { stroke: C.ink, line: 5, r: 12 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 1.5, p.y - k / 2 + 1.5, k - 3, k - 3, (Math.floor(i / N) + i) % 2 ? '#E9C99A' : '#F7E3BC', { r: 4 })
    }
  }

  played(m, pl, before) {
    const turned = before.board.filter((v, i) => v === 1 - pl && this.s.board[i] === pl).length
    if (turned) this.pop(`+${turned}`, { players: [pl], size: 28, color: '#FFFFFF', hold: 0.2, at: { x: this.W / 2, y: 130 } })
  }

  status(pl) {
    const n = this.s.board.filter(v => v === pl).length
    return `${n} pieces · ${Math.max(0, rules.LIMIT - this.s.plies)} moves left`
  }
}
