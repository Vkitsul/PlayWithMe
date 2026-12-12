// Nine Holes (rules in rules/nineholes.js): three pieces each, and they may go to any empty hole. Slanting rows do not count.

import { C, box, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/nineholes.js'

const CELL = 96

export class NineHoles extends TurnBoard {
  get rules() { return rules }
  get count() { return 9 }
  get hint() { return 'Place your three, then move one to any empty hole · three in a row or column wins, slanting does not count' }

  setup() { this.r = 32 }

  spot(i) { return { x: this.w / 2 + ((i % 3) - 1) * CELL, y: this.midY + (Math.floor(i / 3) - 1) * CELL } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const s = CELL * 3 + 24
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#B98A5E', { stroke: C.ink, line: 6, r: 22 })
    for (let i = 0; i < 9; i++) disc(ctx, this.spot(i).x, this.spot(i).y, 37, '#7A4B2A', 4, false)
  }

  turnText() { return this.s.hand[this.s.turn] ? 'Place a piece' : super.turnText() }
  status(pl) { return this.s.hand[pl] ? `${this.s.hand[pl]} to place` : `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` }
}
