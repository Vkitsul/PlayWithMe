// Square Take (rules in rules/squaretake.js): one pile, and buttons for the squares. Scene from Euclid.

import { C, disc, label } from '../draw.js'
import { Euclid } from './euclid.js'
import * as squares from '../rules/squaretake.js'

export class SquareTake extends Euclid {
  get hint() { return 'Take 1, 4, 9, 16, 25 or 36 · whoever takes the last one wins · first to three' }
  get rules() { return squares }
  get cheer() { return 'Last one!' }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  tag(k) { return `−${(k + 1) ** 2}` }

  /** The pile: rows of twelve, the last ones go first. The number stands on the side of the player to move. */
  middle(ctx, a) {
    const n = Math.round(this.tall[0])
    for (let i = 0; i < n; i++) disc(ctx, this.w / 2 + ((i % 12) - 5.5) * 27, this.midY + (Math.floor(i / 12) - 1.5) * 27, 11, '#FFC93D', 3, false)
    label(ctx, `${this.s.nums[0]}`, this.w / 2, this.midY + (a ? -82 : 82), 44, { angle: a })
  }
}
