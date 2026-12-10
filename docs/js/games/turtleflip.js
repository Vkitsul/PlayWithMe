// Turtle Flip (rules in rules/turtleflip.js): turn a shell-up turtle onto its back, and maybe one nearer the pond.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/turtleflip.js'

const { TURTLES, UP } = rules

export class TurtleFlip extends TurnBoard {
  get rules() { return rules }
  get count() { return TURTLES }
  get slides() { return false }
  get hint() { return 'Tap a shell-up turtle to turn it over, then tap it again, or one nearer the pond to turn that too · last move wins' }

  setup() {
    this.cell = Math.min((this.field.h - 300) / (TURTLES + 1), 52)
    this.r = this.cell * 0.42
  }

  /** The row runs down the middle with the pond at the top end, index 0. */
  spot(i) { return { x: this.w / 2, y: this.midY + (i - (TURTLES - 1) / 2 + 0.5) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    const k = this.cell, top = this.spot(0)
    box(ctx, top.x - k * 0.7, top.y - k * 1.4, k * 1.4, k * 0.8, '#4FB4FF', { stroke: C.ink, line: 3, r: 12 })
    box(ctx, top.x - k * 0.6, top.y - k * 0.5, k * 1.2, TURTLES * k, '#C9A06B', { stroke: C.ink, line: 4, r: 12 })
  }

  piece(ctx, x, y, v, i) {
    const r = this.r
    if (v === UP) {
      disc(ctx, x, y, r, '#6CCB5F', 3)
      disc(ctx, x, y, r * 0.55, '#4E9E45', 0)
    } else {
      disc(ctx, x, y, r, '#F2D27A', 3)
      label(ctx, '·ᴗ·', x, y, r * 0.7, { fill: C.ink, outline: null })
    }
    if (this.pick === i) disc(ctx, x, y, r * 0.3, PLAYER_COLOR[this.s.turn], 0)
  }

  turnText() { return this.pick === null ? 'Pick a shell-up turtle' : 'Again to stop, or one nearer the pond' }
  status(pl) { return pl === this.s.turn ? `${this.s.board.filter(v => v === UP).length} shells up` : null }
}
