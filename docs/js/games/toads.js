// Toads & Frogs (rules in rules/toads.js): Blue's toads climb, Red's frogs come down. Step ahead or hop over one
// enemy. Whoever cannot move loses.

import { C, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/toads.js'

const { N } = rules

export class ToadsAndFrogs extends TurnBoard {
  get rules() { return rules }
  get count() { return N }
  get oneTap() { return true }
  get hint() { return 'Tap a piece to step ahead or hop over one enemy · leave them no move' }

  setup() {
    this.g = Math.min(62, (this.field.h - 230) / N)
    this.r = this.g * 0.4
  }

  /** Square 0 is at the bottom. */
  spot(i) { return { x: this.w / 2, y: this.midY + ((N - 1) / 2 - i) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    for (let i = 0; i < N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - this.g * 0.48, p.y - this.g * 0.46, this.g * 0.96, this.g * 0.92, i % 2 ? '#7CC66B' : '#93D47E', { stroke: C.ink, line: 3, r: this.g * 0.3 })
    }
  }

  status(pl) {
    const n = rules.moves({ ...this.s, turn: pl }).length
    return `${n} ${n === 1 ? 'piece' : 'pieces'} can move`
  }
}
