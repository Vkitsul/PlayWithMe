// Notakto (rules in rules/notakto.js): crosses only, on three boards. Three in a row kills a board; don't kill the last.

import { C, box, label, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/notakto.js'

export class Notakto extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.BOARDS * 9 }
  get hint() { return 'Both play crosses · three in a row kills a board · whoever kills the last one loses' }

  setup() {
    this.g = Math.min(this.W * 0.2, (this.field.h - 270) / 10)
    this.r = this.g * 0.36
  }

  center(b) { return { x: this.w / 2, y: this.midY + (b - 1) * this.g * 3.5 } }

  spot(i) {
    const c = this.center(Math.floor(i / 9)), k = i % 9
    return { x: c.x + ((k % 3) - 1) * this.g, y: c.y + (Math.floor(k / 3) - 1) * this.g }
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  piece(ctx, x, y) {
    const k = this.r * 0.8
    seg(ctx, x - k, y - k, x + k, y + k, C.ink, 13)
    seg(ctx, x + k, y - k, x - k, y + k, C.ink, 13)
    seg(ctx, x - k, y - k, x + k, y + k, C.yellow, 7)
    seg(ctx, x + k, y - k, x - k, y + k, C.yellow, 7)
  }

  draw(ctx) {
    const g = this.g
    for (let b = 0; b < rules.BOARDS; b++) {
      const c = this.center(b), dead = rules.dead(this.s, b)
      box(ctx, c.x - g * 1.6, c.y - g * 1.6, g * 3.2, g * 3.2, dead ? '#8C8AA0' : '#FFF6E4', { stroke: C.ink, line: 4, r: 16 })
      for (const k of [-0.5, 0.5]) {
        seg(ctx, c.x + k * g, c.y - g * 1.4, c.x + k * g, c.y + g * 1.4, 'rgba(36,33,59,0.5)', 3)
        seg(ctx, c.x - g * 1.4, c.y + k * g, c.x + g * 1.4, c.y + k * g, 'rgba(36,33,59,0.5)', 3)
      }
    }
    super.draw(ctx)
    for (let b = 0; b < rules.BOARDS; b++) if (rules.dead(this.s, b)) {
      const c = this.center(b)
      label(ctx, '✖', c.x, c.y, g * 2.2, { fill: 'rgba(255,90,107,0.55)', outline: null })
    }
  }

  turnText() { return 'Place a cross' }
  status(pl) {
    const live = [0, 1, 2].filter(b => !rules.dead(this.s, b)).length
    return pl === this.s.turn ? `${live} ${live === 1 ? 'board' : 'boards'} left` : null
  }
}
