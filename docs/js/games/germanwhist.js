// German Whist (rules in rules/germanwhist.js). The scene is Tressette's, with the top card of the stock lying open.

import { label } from '../draw.js'
import { Tressette } from './tressette.js'
import { SUITS, suitOf } from '../rules/scopa.js'
import * as rules from '../rules/germanwhist.js'

export class GermanWhist extends Tressette {
  get rules() { return rules }
  get hint() { return 'Follow suit if you can · win the open card, then win most of the last ten tricks' }

  status(pl) {
    const trump = `trump ${SUITS[suitOf(this.s.trump)]}`
    return this.s.deck.length ? `Play for the open card · ${trump}` : `${rules.score(this.s)[pl]} tricks · them ${rules.score(this.s)[1 - pl]} · ${trump}`
  }

  drawDeck(ctx, a) {
    const { deck } = this.s, tx = this.w / 2 - 130, ty = this.midY
    if (!deck.length) return
    this.card(ctx, tx - 14, ty, 0, a, false)
    this.card(ctx, tx + 18, ty, deck[0], a, true)
    label(ctx, String(deck.length), tx - 22, ty, 18, {})
  }
}
