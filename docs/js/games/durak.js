// Durak (rules in rules/durak.js), with the cards of Crazy Eights (games/crazyeights.js). Your cards are face up only on your
// own turn.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { label } from '../draw.js'
import { SUITS } from '../rules/crazyeights.js'
import { CrazyEights } from './crazyeights.js'
import * as rules from '../rules/durak.js'

export class Durak extends CrazyEights {
  get hint() { return 'Attack with a card · beat it with a higher one or a trump, or take it all · the last one with cards loses' }

  build() {
    this.s = rules.deal()
    this.sort()
  }

  get turn() { return rules.turnOf(this.s) }

  /** Suits together, trumps on the right. */
  sort() {
    for (const h of this.s.hands) h.sort((a, b) => this.value(a) - this.value(b))
  }

  value(n) { return (Math.floor(n / 13) === this.s.trump ? 100 : Math.floor(n / 13) * 20) + rules.high(n) }

  deckAt() { return { x: 52, y: this.midY } }
  pairAt(k) { return { x: 122 + k * Math.min(58, 240 / Math.max(1, this.s.table.length - 1)), y: this.midY } }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || pl !== this.turn) return
    const l = this.lp(x, y, pl), hand = this.s.hands[pl], can = rules.moves(this.s), b = this.passAt(), word = can.find(m => typeof m === 'string')
    if (word && Math.abs(l.x - b.x) < 80 && Math.abs(l.y - b.y) < 24) return this.go(word)
    let k = -1
    hand.forEach((_, j) => { const c = this.cardAt(j, hand.length); if (Math.abs(c.x - l.x) < this.cw / 2 && Math.abs(c.y - l.y) < 40) k = j })
    if (k < 0) return
    if (can.includes(hand[k])) return this.go(hand[k])
    sfx('thud')
    buzz(20)
  }

  go(m) {
    this.s = rules.play(this.s, m)
    this.sort()
    sfx(m === 'take' ? 'thud' : 'tap')
    buzz(8)
    // Nothing to choose: the fight ends by itself.
    if (typeof m !== 'string' && this.turn === this.s.attacker && rules.moves(this.s).length === 1 && (!this.s.hands[0].length || !this.s.hands[1].length)) this.s = rules.play(this.s, 'done')
    const w = rules.winner(this.s)
    if (w !== null) this.finish(w < 0 ? null : w)
  }

  draw(ctx) {
    const s = this.s, d = this.deckAt(), a = this.angle(this.turn), can = rules.moves(s), up = this.turn ? -1 : 1
    if (s.deck.length) {
      this.card(ctx, d.x, d.y - 16 * up, s.deck[0], a + Math.PI / 2, true)
      if (s.deck.length > 1) this.card(ctx, d.x, d.y + 6 * up, 0, a, false)
      label(ctx, `${s.deck.length}`, d.x, d.y + 14 * up, 20, { angle: a })
    }
    const o = s.deck.length ? 62 : 0
    label(ctx, SUITS[s.trump], d.x, d.y - o * up, 34, { angle: a, fill: s.trump === 1 || s.trump === 2 ? '#E0364F' : '#1F2340', outline: '#FFFDF7' })
    s.table.forEach(([x, y], k) => {
      const p = this.pairAt(k)
      this.card(ctx, p.x, p.y - 14, x, a, true)
      if (y !== undefined) this.card(ctx, p.x + 9, p.y + 18, y, a, true)
    })
    for (const pl of PLAYERS) {
      const mine = pl === this.turn || this.over
      s.hands[pl].forEach((n, k) => {
        const c = this.cardAt(k, s.hands[pl].length), q = this.sp(c.x, c.y + (mine && !this.over && can.includes(n) ? 12 : 0), pl)
        this.card(ctx, q.x, q.y, n, this.angle(pl), mine)
      })
    }
    const word = can.find(m => typeof m === 'string'), turn = this.over ? -1 : this.turn
    if (!this.over && word) this.button(ctx, word === 'take' ? 'Take them' : 'That’s all', this.passAt(), turn, '#FFFDF7', 150)
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, word === 'take' ? 'Beat it or take it' : word ? 'Add the same number' : `Attack · trumps are ${SUITS[s.trump]}`)
  }
}
