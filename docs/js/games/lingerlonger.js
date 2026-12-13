// Linger Longer (rules in rules/lingerlonger.js), on the scene of Knockout Whist (games/knockoutwhist.js).

import { C, label } from '../draw.js'
import { KnockoutWhist } from './knockoutwhist.js'
import * as rules from '../rules/lingerlonger.js'

export class LingerLonger extends KnockoutWhist {
  get rules() { return rules }
  get hint() { return 'Follow suit, ace high · win a trick and you draw a card, lose it and you do not · keep cards longer · first to two hands' }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  news({ best, left }) { this.pop(`Still here! ${left} ${left > 1 ? 'cards' : 'card'} left`, { players: [best], size: 28, color: C.yellow, hold: 0.6 }) }

  status(pl) {
    const { hands, points } = this.s
    return `Cards ${hands[pl].length} – ${hands[1 - pl].length} · hands ${points[pl]} – ${points[1 - pl]} · first to ${rules.GOAL}`
  }

  drawDeck(ctx, a) {
    super.drawDeck(ctx, a)
    this.card(ctx, this.w / 2 - 140, this.midY, 0, a, false)
    label(ctx, `${this.s.deck.length}`, this.w / 2 - 140, this.midY, 18, { angle: a })
  }
}
