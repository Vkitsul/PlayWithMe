// Four Not Three (rules in rules/fournotthree.js): four in a line wins, three in a line loses.

import { C, circle } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/fournotthree.js'

const { N, CELLS } = rules

export class FourNotThree extends TurnBoard {
  get rules() { return rules }
  get count() { return CELLS.length }
  get hint() { return 'Place a stone · four in a straight line wins · but three in a line loses!' }

  setup() {
    this.g = Math.min((this.W - 20) / (2 * N - 1), (this.field.h - 280) / ((2 * N - 1) * 0.87), 50)
    this.r = this.g * 0.4
  }

  spot(i) {
    const [q, r] = CELLS[i]
    return { x: this.w / 2 + (q + r / 2) * this.g, y: this.midY + r * this.g * 0.87 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    for (let i = 0; i < CELLS.length; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.g * 0.5)
      ctx.fillStyle = '#E9C79A'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, p.x, p.y, this.g * 0.2)
      ctx.fillStyle = 'rgba(122,69,35,0.35)'
      ctx.fill()
    }
  }

  played(m, pl) {
    const r = this.s.result
    if (r === pl) this.pop('Four in a row!', { size: 40, color: C.yellow, hold: 1 })
    else if (r === 1 - pl) this.pop('Three in a row… oops!', { size: 34, color: C.yellow, hold: 1 })
  }
}
