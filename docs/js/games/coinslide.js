// Coin Slide (rules in rules/coinslide.js): slide coins toward the purse; drop in the gold coin to win.

import { C, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/coinslide.js'

const { SQUARES, PURSE, GOLD } = rules

export class CoinSlide extends TurnBoard {
  get rules() { return rules }
  get count() { return SQUARES + 1 }
  get hint() { return 'Slide a coin toward the purse, never over another · drop in the gold coin to win' }

  setup() {
    this.cell = Math.min((this.field.h - 300) / (SQUARES + 1.5), 60)
    this.r = this.cell * 0.4
  }

  /** The strip runs down the middle; the purse sits at the left-hand end for both, here drawn at the top. */
  spot(i) {
    const k = i === PURSE ? -1.3 : i
    return { x: this.w / 2, y: this.midY + (k - (SQUARES - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'vault')
    const k = this.cell, a = this.spot(0)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, k + 16, SQUARES * k + 16, '#2E6B4F', { stroke: C.ink, line: 5, r: 12 })
    for (let i = 0; i < SQUARES; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, '#3F8A66', { r: 6 })
    }
    const p = this.spot(PURSE)
    disc(ctx, p.x, p.y, this.r * 1.3, '#8A5230', 4)
    label(ctx, '👛', p.x, p.y, this.r * 1.3, { outline: null })
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r, v === GOLD ? '#FFC93D' : '#D7DCE2', 3)
    disc(ctx, x, y, this.r * 0.6, v === GOLD ? '#FFD96B' : '#EEF1F4', 2)
  }

  turnText() { return this.pick === null ? 'Pick a coin' : 'Slide it' }
  status() { return 'Drop the gold coin in the purse to win' }
}
