// Northcott's Game (rules in rules/northcott.js): six lanes, slide toward the other piece, back away at most five times.

import { C, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/northcott.js'

const { LANES, LEN } = rules

export class Northcott extends TurnBoard {
  get rules() { return rules }
  get count() { return LANES * LEN }
  get wears() { return 'chef' }
  get hint() { return 'Slide a piece along its lane, never past the other · leave them no move' }

  setup() {
    this.gx = Math.min(60, (this.W - 30) / LANES)
    this.gy = Math.min(60, (this.field.h - 250) / LEN)
    this.r = Math.min(this.gx, this.gy) * 0.38
  }

  /** Lanes run up the screen, square 0 at the bottom. */
  spot(i) { return { x: this.w / 2 + (Math.floor(i / LEN) - (LANES - 1) / 2) * this.gx, y: this.midY + ((LEN - 1) / 2 - (i % LEN)) * this.gy } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    for (let l = 0; l < LANES; l++) {
      const a = this.spot(l * LEN + LEN - 1), w = this.gx * 0.78
      box(ctx, a.x - w / 2, a.y - this.gy / 2, w, this.gy * LEN, '#E9C99A', { stroke: C.ink, line: 4, r: w / 2 })
      for (let p = 0; p < LEN; p++) {
        const q = this.spot(l * LEN + p)
        box(ctx, q.x - w * 0.3, q.y - 1, w * 0.6, 2, 'rgba(122,74,38,0.3)')
      }
    }
  }

  status(pl) { return `${this.s.backs[pl]} backward moves left` }
}
