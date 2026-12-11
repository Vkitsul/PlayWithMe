// Coin Line (rules in rules/coinline.js): take a coin from either end of the line. The bigger total wins.

import { C, PLAYER_COLOR, disc, label, seg, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/coinline.js'

const { COINS } = rules, HALF = COINS / 2

export class CoinLine extends TurnBoard {
  get rules() { return rules }
  get count() { return COINS }
  get slides() { return false }
  get hint() { return 'Take a coin from either end of the line · the bigger total wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / HALF, 56)
    this.r = this.cell * 0.42
  }

  /** The line runs along one row and back along the next. */
  spot(i) {
    const k = i < HALF ? i : COINS - 1 - i
    return { x: this.w / 2 + (k - (HALF - 1) / 2) * this.cell, y: this.midY + (i < HALF ? -0.75 : 0.75) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    for (let i = 1; i < COINS; i++) {
      const a = this.spot(i - 1), b = this.spot(i)
      seg(ctx, a.x, a.y, b.x, b.y, '#8A5230', 6)
    }
  }

  piece(ctx, x, y, v, i) {
    const end = this.legal().some(m => m.to === i)
    if (end) disc(ctx, x, y, this.r + 6 + Math.sin(this.time * 6) * 1.5, PLAYER_COLOR[this.s.turn], 0, false)
    disc(ctx, x, y, this.r, '#FFC93D', 3)
    shine(ctx, x, y, this.r)
    label(ctx, String(v), x, y, this.r * 1.05, { fill: '#8A5230', outline: null, angle: this.angle(this.s.turn) })
  }

  played(m, pl, before) {
    const p = this.spot(m.to)
    this.pop(`+${before.board[m.to]}`, { at: this.lp(p.x, p.y, pl), players: [pl], size: 26, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  turnText() { return 'Take an end coin' }
  status(pl) { return `You ${this.s.score[pl]} · them ${this.s.score[1 - pl]}` }
}
