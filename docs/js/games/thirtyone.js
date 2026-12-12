// Thirty-One (rules in rules/thirtyone.js): four cards each of one to six, and one running total. Scene from Euclid.

import { C, box, label } from '../draw.js'
import { Euclid } from './euclid.js'
import * as cards from '../rules/thirtyone.js'

export class ThirtyOne extends Euclid {
  get hint() { return 'Add one to six to the total, each only four times · reach 31, or leave no move, to win' }
  get rules() { return cards }
  get cheer() { return this.s.nums[0] === cards.TARGET ? '31!' : 'No move left!' }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  may(k) { return cards.may(this.s, k + 1) }
  tag(k) { return `+${k + 1}` }
  ask() { return `${cards.TARGET - this.s.nums[0]} to go` }

  /** A column of cards for each number, and the total between them. */
  middle(ctx, a) {
    this.s.left.forEach((left, i) => {
      for (let k = 0; k < cards.EACH; k++) {
        const x = this.w / 2 + (i - 2.5) * 46, y = this.midY + (k < 2 ? -1 : 1) * (k % 2 ? 92 : 56), on = k < left
        box(ctx, x - 17, y - 16, 34, 32, on ? C.cream : 'rgba(36,33,59,0.3)', on ? { stroke: C.ink, line: 3, r: 6 } : { r: 6 })
        if (on) label(ctx, `${i + 1}`, x, y, 18, { angle: a })
      }
    })
    label(ctx, `${Math.round(this.tall[0])}`, this.w / 2, this.midY, 46, { angle: a })
  }
}
