// Pick Fifteen (rules in rules/fifteen.js): take numbers in turn; three of yours adding up to 15 wins.

import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/fifteen.js'

export class PickFifteen extends TurnBoard {
  get rules() { return rules }
  get count() { return 9 }
  get hint() { return 'Take a number in turn · three of yours that add up to exactly 15 win' }

  setup() {
    this.cell = Math.min((this.W - 60) / 3, (this.field.h - 320) / 3, 104)
    this.r = this.cell * 0.42
  }

  spot(i) { return { x: this.w / 2 + ((i % 3) - 1) * this.cell, y: this.midY + (Math.floor(i / 3) - 1) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    for (let i = 0; i < 9; i++) {
      const p = this.spot(i), k = this.cell
      box(ctx, p.x - k / 2 + 6, p.y - k / 2 + 6, k - 12, k - 12, 'rgba(36,33,59,0.18)', { r: 14 })
    }
  }

  /** Every number is a card; taken ones turn their owner's color. Numbers stand upright for the side to play. */
  draw(ctx) {
    const k = this.cell, win = this.over && this.won !== null ? rules.trio(this.s, this.won) : null
    for (let i = 0; i < 9; i++) {
      const p = this.spot(i), v = this.s.board[i], lift = win?.includes(i) ? Math.abs(Math.sin(this.time * 7 + i)) * 8 : 0
      box(ctx, p.x - k / 2 + 8, p.y - k / 2 + 8 - lift, k - 16, k - 16, v < 0 ? '#FFFDF7' : PLAYER_COLOR[v], { stroke: C.ink, line: 4, r: 14 })
      label(ctx, String(i + 1), p.x, p.y - lift, k * 0.45, { angle: this.angle(v < 0 ? this.s.turn : v), fill: v < 0 ? C.ink : C.white, outline: v < 0 ? null : undefined })
    }
    super.draw(ctx)
  }

  piece() {}
  turnText() { return 'Take a number' }
  status(pl) {
    const mine = this.s.board.flatMap((v, i) => (v === pl ? [i + 1] : []))
    return mine.length ? `Yours: ${mine.join(' · ')}` : 'Three that make 15'
  }
}
