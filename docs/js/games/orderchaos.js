// Order & Chaos (rules in rules/orderchaos.js): both place X or O. Order wants five alike in a row, Chaos wants none.

import { C, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/orderchaos.js'

const { N, X, O } = rules

export class OrderAndChaos extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Place an X or an O · Order wants five alike in a row, Chaos fills the board without one' }

  setup() {
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 300) / N)
    this.r = this.cell * 0.4
    this.mark = [X, X]
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, N * k + 16, N * k + 16, '#FFF6E4', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, '#F2E2C4', { r: 8 })
    }
  }

  /** The switch sits under each player's turn line. */
  switchAt() { return { x: this.W / 2, y: 124 } }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), b = this.switchAt()
    if (Math.abs(l.x - b.x) < 90 && Math.abs(l.y - b.y) < 24) {
      this.mark[pl] = this.mark[pl] === X ? O : X
      return
    }
    const ms = this.legal(), turn = this.s.turn
    const to = this.near(x, y, j => ms.some(m => m.to === j))
    if (to !== null) this.go({ to, mark: this.mark[turn] })
  }

  piece(ctx, x, y, v) {
    label(ctx, v === X ? 'X' : 'O', x, y, this.r * 1.9, { fill: v === X ? '#FF8F3A' : '#B98CFF' })
  }

  draw(ctx) {
    super.draw(ctx)
    const win = this.over ? this.rules.five(this.s) : null
    if (win) for (const i of win) {
      const p = this.spot(i)
      box(ctx, p.x - this.r, p.y - this.r, this.r * 2, this.r * 2, 'rgba(255,201,61,0.35)', { r: 10 })
    }
    for (const pl of [0, 1]) if (!this.over) this.button(ctx, `Placing ${this.mark[pl] === X ? 'X' : 'O'} · switch`, this.switchAt(), pl, this.mark[pl] === X ? '#FFC08A' : '#D9C2FF', 190)
  }

  turnText() { return 'Place a mark' }
  status(pl) { return pl === this.s.order ? 'You are Order: five alike in a row' : 'You are Chaos: stop every five' }
}
