// Wild Tic-Tac-Toe (rules in rules/wildttt.js): place an X or an O; complete any line of three to win.

import { C, box } from '../draw.js'
import { OrderAndChaos } from './orderchaos.js'
import * as rules from '../rules/wildttt.js'

const { X } = rules

export class WildTicTacToe extends OrderAndChaos {
  get rules() { return rules }
  get count() { return 9 }
  get hint() { return 'Place an X or an O · whoever completes three of the same in a line wins' }

  setup() {
    this.cell = Math.min((this.W - 60) / 3, (this.field.h - 320) / 3, 110)
    this.r = this.cell * 0.4
    this.mark = [X, X]
  }

  spot(i) { return { x: this.w / 2 + ((i % 3) - 1) * this.cell, y: this.midY + (1 - Math.floor(i / 3)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, a = this.spot(6)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, 3 * k + 16, 3 * k + 16, '#FFF6E4', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < 9; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, '#F2E2C4', { r: 10 })
    }
  }

  status() { return 'Any three alike in a line wins' }
}
