// Cram (rules in rules/cram.js): lay a domino on two free squares, either way. Lay the last one to win.

import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/cram.js'

const { COLS, ROWS } = rules

export class Cram extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get slides() { return false }
  get hint() { return 'Tap two free squares side by side to lay a domino · lay the last one to win' }

  setup() {
    this.cell = Math.min((this.W - 30) / COLS, (this.field.h - 270) / ROWS, 70)
    this.r = this.cell * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, a = this.spot((ROWS - 1) * COLS)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, COLS * k + 16, ROWS * k + 16, '#4B6B57', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, (i + Math.floor(i / COLS)) % 2 ? '#DDE9D2' : '#F7F4E3', { r: 6 })
    }
  }

  /** Squares are drawn as whole dominoes below, so single squares draw nothing. */
  piece() {}

  draw(ctx) {
    const k = this.cell
    for (const [a, b, pl] of this.s.laid) {
      const p = this.spot(a), q = this.spot(b), x = Math.min(p.x, q.x), y = Math.min(p.y, q.y)
      box(ctx, x - k / 2 + 5, y - k / 2 + 5, Math.abs(p.x - q.x) + k - 10, Math.abs(p.y - q.y) + k - 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 10 })
    }
    if (this.pick !== null) {
      const p = this.spot(this.pick)
      circle(ctx, p.x, p.y, k * 0.36)
      ctx.fillStyle = 'rgba(255,201,61,0.8)'
      ctx.fill()
    }
    super.draw(ctx)
  }

  turnText() { return this.pick === null ? 'Tap a free square' : 'Now one beside it' }
  status(pl) { return pl === this.s.turn ? 'Lay the last domino to win' : null }
}
