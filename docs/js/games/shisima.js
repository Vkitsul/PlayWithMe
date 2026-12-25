// Shisima (rules in rules/shisima.js): step along the lines of the octagon; three in a row through the middle wins.

import { C, circle, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/shisima.js'

export class Shisima extends TurnBoard {
  get rules() { return rules }
  get count() { return 9 }
  get wears() { return 'bug' }
  get hint() { return 'Step along a line to the next empty point · three in a row through the middle wins' }

  setup() {
    this.R = Math.min(this.W * 0.38, this.H * 0.72)
    this.r = this.R * 0.2
  }

  spot(i) {
    if (i === rules.CENTER) return { x: this.w / 2, y: this.midY }
    const a = (i * Math.PI) / 4 - Math.PI / 2
    return { x: this.w / 2 + Math.cos(a) * this.R, y: this.midY + Math.sin(a) * this.R }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    const o = this.spot(8)
    circle(ctx, o.x, o.y + 8, this.R * 1.32)
    ctx.fillStyle = 'rgba(36,33,59,0.3)'
    ctx.fill()
    circle(ctx, o.x, o.y, this.R * 1.32)
    ctx.fillStyle = '#E9C99A'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (let i = 0; i < 8; i++) {
      const p = this.spot(i), q = this.spot((i + 1) % 8)
      seg(ctx, p.x, p.y, q.x, q.y, '#7A4A26', 7)
      if (i < 4) {
        const z = this.spot(i + 4)
        seg(ctx, p.x, p.y, z.x, z.y, '#7A4A26', 7)
      }
    }
    for (let i = 0; i < 9; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.r * 0.38)
      ctx.fillStyle = '#F7E3BC'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }

  status() { return `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` }
}
