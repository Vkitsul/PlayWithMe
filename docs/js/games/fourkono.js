// Four Field Kono (rules in rules/fourkono.js): step, or jump one of your own onto an enemy to take it.

import { C, box, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/fourkono.js'

const { N } = rules

export class FourFieldKono extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get wears() { return 'gat' }
  get hint() { return 'Step to a free point · take by jumping over one of your own onto an enemy · no move and you lose' }

  setup() {
    this.cell = Math.min((this.W - 60) / (N - 1), (this.field.h - 320) / (N - 1), 96)
    this.r = this.cell * 0.3
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k * 0.45, a.y - k * 0.45, (N - 1) * k + k * 0.9, (N - 1) * k + k * 0.9, '#F2D9AE', { stroke: C.ink, line: 5, r: 18 })
    for (let r = 0; r < N; r++) {
      const p = this.spot(r * N), q = this.spot(r * N + N - 1), u = this.spot(r), v = this.spot((N - 1) * N + r)
      seg(ctx, p.x, p.y, q.x, q.y, '#8A5230', 5)
      seg(ctx, u.x, u.y, v.x, v.y, '#8A5230', 5)
    }
  }

  played(m, pl) {
    if (!m.take) return
    const p = this.spot(m.to)
    this.puff(p.x, p.y, C.white, 14, 8)
  }

  status(pl) { return `${this.s.board.filter(v => v === pl).length} pieces · ${Math.max(0, rules.QUIET - this.s.quiet)} to a draw` }
}
