// Pong Hau K'i (rules in rules/ponghauki.js): two pieces each on five points; leave the other player stuck.

import { C, circle, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/ponghauki.js'

export class PongHauKi extends TurnBoard {
  get rules() { return rules }
  get count() { return 5 }
  get oneTap() { return true }
  get wears() { return 'cone' }
  get hint() { return 'Tap a piece to slide it to the empty point · leave them no move' }

  setup() {
    this.g = Math.min(this.W * 0.36, this.H * 0.6)
    this.r = this.g * 0.28
  }

  spot(i) {
    const g = this.g, x = this.w / 2, y = this.midY
    return [{ x: x - g, y: y - g }, { x: x + g, y: y - g }, { x, y }, { x: x - g, y: y + g }, { x: x + g, y: y + g }][i]
  }

  drawStatic(ctx) {
    this.ground(ctx, 'festival')
    for (const [a, b] of [[0, 2], [1, 2], [3, 2], [4, 2], [0, 3], [1, 4], [3, 4]]) {
      const p = this.spot(a), q = this.spot(b)
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 14)
      seg(ctx, p.x, p.y, q.x, q.y, '#E9C99A', 8)
    }
    for (let i = 0; i < 5; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.r * 0.5)
      ctx.fillStyle = '#F7E3BC'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  status() { return `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` }
}
