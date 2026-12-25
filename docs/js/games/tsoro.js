// Tsoro Yematatu (rules in rules/tsoro.js): three pieces each on a seven-point triangle. Three in a line wins.

import { C, circle, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/tsoro.js'

export class Tsoro extends TurnBoard {
  get rules() { return rules }
  get count() { return 7 }
  get oneTap() { return true }
  get wears() { return 'straw' }
  get hint() { return 'Place your three, then step or jump over one piece · three in a line wins' }

  setup() {
    this.g = Math.min(this.W * 0.4, (this.field.h - 300) / 2)
    this.r = this.g * 0.2
  }

  /** The apex points away from the middle line, to the left, so both players read the triangle the same way. */
  spot(i) {
    const g = this.g, x = this.w / 2, y = this.midY
    if (i === 0) return { x: x - g * 1.1, y }
    const row = i < 4 ? 1 : 2, k = (i - 1) % 3 - 1
    return { x: x - g * 1.1 + row * g * 1.1, y: y + k * g * row * 0.55 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    for (const l of rules.LINES) {
      const p = this.spot(l[0]), q = this.spot(l[2])
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 14)
      seg(ctx, p.x, p.y, q.x, q.y, '#E9C99A', 8)
    }
    for (let i = 0; i < 7; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.r * 0.55)
      ctx.fillStyle = '#F7E3BC'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  turnText() { return this.s.hand[this.s.turn] ? 'Place a piece' : super.turnText() }
  status(pl) { return this.s.hand[pl] ? `${this.s.hand[pl]} to place` : `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` }
}
