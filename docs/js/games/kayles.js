// Kayles (rules in rules/kayles.js): knock down one pin or two side by side. Whoever knocks the last one wins.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/kayles.js'

const { PINS } = rules

export class Kayles extends TurnBoard {
  get rules() { return rules }
  get count() { return PINS }
  get slides() { return false }
  get hint() { return 'Tap a pin, then the same pin or the one next to it · take the last pin to win' }

  setup() {
    this.g = Math.min(58, (this.field.h - 230) / PINS)
    this.r = this.g * 0.42
  }

  spot(i) { return { x: this.w / 2, y: this.midY + (i - (PINS - 1) / 2) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const a = this.spot(0), b = this.spot(PINS - 1)
    box(ctx, this.w / 2 - 46, a.y - this.g * 0.8 + 8, 92, b.y - a.y + this.g * 1.6, 'rgba(20,20,50,0.3)', { r: 24 })
    box(ctx, this.w / 2 - 46, a.y - this.g * 0.8, 92, b.y - a.y + this.g * 1.6, '#E7C08A', { stroke: C.ink, line: 5, r: 24 })
    for (let i = 0; i < PINS; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, 6)
      ctx.fillStyle = 'rgba(122,74,38,0.4)'
      ctx.fill()
    }
  }

  /** A skittle seen from above: a white top with a red band. */
  piece(ctx, x, y, v, i) {
    disc(ctx, x, y, this.r, this.pick === i ? '#FFE48A' : '#FFFDF7', 3)
    circle(ctx, x, y, this.r * 0.62)
    ctx.lineWidth = this.r * 0.18
    ctx.strokeStyle = C.red
    ctx.stroke()
    circle(ctx, x - this.r * 0.25, y - this.r * 0.25, this.r * 0.16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
  }

  turnText() { return this.pick === null ? 'Pick a pin' : 'Same pin, or one next to it' }

  played(m) {
    for (const i of new Set([m.from, m.to])) {
      const p = this.spot(i)
      this.puff(p.x, p.y, '#FFFFFF', 8, 4)
    }
    sfx('hit')
    buzz(14)
  }

  status(pl) { return pl === this.s.turn ? `${this.s.board.filter(v => v >= 0).length} pins left` : null }
}
