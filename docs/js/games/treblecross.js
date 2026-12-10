// Treblecross (rules in rules/treblecross.js): one row, one mark for both. Make three X in a row to win.

import { C, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/treblecross.js'

const { CELLS } = rules

export class Treblecross extends TurnBoard {
  get rules() { return rules }
  get count() { return CELLS }
  get hint() { return 'Both of you place X · whoever makes three X in a row wins' }

  setup() {
    this.cell = Math.min((this.field.h - 250) / CELLS, 64)
    this.r = this.cell * 0.42
  }

  spot(i) { return { x: this.w / 2, y: this.midY + (i - (CELLS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell, a = this.spot(0)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, k + 16, CELLS * k + 16, '#FFF6E4', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < CELLS; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, '#F2E2C4', { r: 8 })
    }
  }

  piece(ctx, x, y) { label(ctx, 'X', x, y, this.r * 1.8, { fill: '#FF8F3A' }) }

  draw(ctx) {
    super.draw(ctx)
    const win = this.over ? rules.three(this.s) : null
    if (win) for (const i of win) {
      const p = this.spot(i)
      box(ctx, p.x - this.r, p.y - this.r, this.r * 2, this.r * 2, 'rgba(255,201,61,0.4)', { r: 8 })
    }
  }

  turnText() { return 'Place an X' }
  status(pl) { return pl === this.s.turn ? 'Never leave two X close together' : null }
}
