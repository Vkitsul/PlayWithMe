// Achi (rules in rules/achi.js): place your four pieces, then slide them along the lines. Three in a row wins.

import { C } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/achi.js'

export class Achi extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.N }
  get wears() { return 'bug' }
  get hint() { return 'Place four pieces, then slide along the lines · three in a row wins' }

  setup() {
    this.g = Math.min(this.W * 0.36, this.H * 0.55)
    this.r = this.g * 0.24
  }

  spot(i) { return { x: this.w / 2 + ((i % 3) - 1) * this.g, y: this.midY + (Math.floor(i / 3) - 1) * this.g } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const g = this.g, o = this.spot(4)
    ctx.fillStyle = '#E8C48A'
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(o.x - g - this.r * 1.8, o.y - g - this.r * 1.8, 2 * g + this.r * 3.6, 2 * g + this.r * 3.6, 24)
    ctx.fill()
    ctx.stroke()
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#7A4A26'
    ctx.beginPath()
    for (const [a, , c] of rules.LINES) {
      const p = this.spot(a), q = this.spot(c)
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
    }
    ctx.stroke()
    for (let i = 0; i < 9; i++) {
      const p = this.spot(i)
      ctx.beginPath()
      ctx.arc(p.x, p.y, this.r * 0.4, 0, Math.PI * 2)
      ctx.fillStyle = '#F7E3BC'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  turnText() { return this.s.placed[this.s.turn] < rules.PIECES ? 'Place a piece' : super.turnText() }

  status(pl) {
    const left = rules.PIECES - this.s.placed[pl]
    return left ? `${left} to place` : `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw`
  }
}
