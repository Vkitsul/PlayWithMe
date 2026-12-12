// Picaria (rules in rules/picaria.js): three pieces each on thirteen points. Three in a row along a line wins.

import { C, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/picaria.js'

export class Picaria extends TurnBoard {
  get rules() { return rules }
  get count() { return 13 }
  get oneTap() { return true }
  get hint() { return 'Place your three, not in the centre · then step along the lines · three in a row wins' }

  setup() {
    this.g = Math.min((this.W - 70) / 4, (this.field.h - 320) / 4)
    this.r = this.g * 0.36
  }

  spot(i) { return { x: this.w / 2 + (rules.AT[i][0] - 2) * this.g, y: this.midY + (rules.AT[i][1] - 2) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    for (const [col, w] of [[C.ink, 14], ['#E9C99A', 8]]) for (const [a, , c] of rules.LINES) {
      const p = this.spot(a), q = this.spot(c)
      seg(ctx, p.x, p.y, q.x, q.y, col, w)
    }
    for (let i = 0; i < 13; i++) disc(ctx, this.spot(i).x, this.spot(i).y, this.r * 0.55, i === 4 ? '#D9825B' : '#F7E3BC', 3, false)
  }

  turnText() { return this.s.hand[this.s.turn] ? 'Place a piece' : super.turnText() }
  status(pl) { return this.s.hand[pl] ? `${this.s.hand[pl]} to place` : `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` }
}
