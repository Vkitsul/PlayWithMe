// Tressette (rules in rules/tressette.js). Tap a card to play it; answer in the suit led if you can. The scene is
// Briscola's (games/briscola.js) with ten cards in hand and no trump.

import { label } from '../draw.js'
import { Briscola } from './briscola.js'
import * as rules from '../rules/tressette.js'

export class Tressette extends Briscola {
  get rules() { return rules }
  get hint() { return 'Follow the suit led if you can · threes are highest, then twos and aces · most points wins' }

  /** Ten cards overlap in one row. */
  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * 33, y: 90 } }

  status(pl) {
    const t = rules.thirds(this.s)[pl]
    return `${Math.floor(t / 3)}${t % 3 ? ` ${t % 3}/3` : ''} points · ${this.s.won[pl].length / 2} tricks`
  }

  drawDeck(ctx, a) {
    const s = this.s, tx = this.w / 2 - 130, ty = this.midY
    if (!s.deck.length) return
    this.card(ctx, tx, ty, 0, a, false)
    label(ctx, String(s.deck.length), tx, ty, 18, {})
  }
}
