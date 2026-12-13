// Écarté (rules in rules/ecarte.js), on the scene of Sixty-Six (games/sixtysix.js).

import { C, label } from '../draw.js'
import { SUITS } from '../rules/crazyeights.js'
import { Briscola } from './briscola.js'
import { SixtySix } from './sixtysix.js'
import * as rules from '../rules/ecarte.js'

const red = k => k === 1 || k === 2

export class Ecarte extends SixtySix {
  get rules() { return rules }
  get hint() { return 'King, queen, jack, ace, ten · follow suit and beat it if you can, else trump · three tricks 1 point, all five 2 · first to 5' }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  build() {
    super.build()
    this.king()
  }

  /** Whoever was dealt the king of trumps hears about it. */
  king() { if (this.s.lucky >= 0) this.after(0.4, () => this.pop(`King of ${SUITS[this.s.trump]}! +1`, { players: [this.s.lucky], size: 30, color: C.yellow, hold: 0.8 })) }

  touchDown(id, x, y, pl) {
    const s = this.s
    super.touchDown(id, x, y, pl)
    if (this.s === s || !this.s.ended || this.s.ended === s.ended) return
    this.after(0.5, () => this.news(this.s.ended))
    if (rules.winner(this.s) === null) this.after(1.3, () => this.king())
  }

  news({ best, got }) { this.pop(`${got > 1 ? 'All five!' : 'Hand won!'} +${got}`, { players: [best], size: 34, color: C.yellow, hold: 0.6 }) }

  draw(ctx) { Briscola.prototype.draw.call(this, ctx) }

  status(pl) {
    const { tricks, points } = this.s
    return `Tricks ${tricks[pl]} – ${tricks[1 - pl]} · points ${points[pl]} – ${points[1 - pl]} · first to ${rules.GOAL}`
  }

  drawDeck(ctx, a) {
    const x = this.w / 2 - 140, y = this.midY, t = this.s.trump
    this.card(ctx, x, y, this.s.up, a, true)
    label(ctx, `${SUITS[t]} trumps`, this.w / 2 + 140, y, 17, { angle: a, outline: '#FFFDF7', fill: red(t) ? '#E0364F' : C.ink })
  }
}
