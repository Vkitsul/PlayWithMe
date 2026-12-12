// Go Fish (rules in rules/gofish.js). Tap a pile of your cards to ask for that value. Cards are drawn as in Scopa
// (games/scopa.js); only the player whose turn it is sees their hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, disc, label } from '../draw.js'
import { Scopa } from './scopa.js'
import { valueOf } from '../rules/scopa.js'
import * as rules from '../rules/gofish.js'

const NAMES = ['', 'aces', 'twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens']

export class GoFish extends Scopa {
  get hint() { return 'Tap cards to ask for that number · four of a kind make a book · most of the ten books wins' }

  build() {
    this.s = rules.deal(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.hold = false
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  /** One pile for every value in the hand. */
  piles(pl) {
    const hand = this.s.hands[pl], values = [...new Set(hand.map(valueOf))].sort((a, b) => a - b), gap = Math.min(58, (this.W - 60) / Math.max(1, values.length - 1))
    return values.map((v, k) => ({ v, n: hand.filter(c => valueOf(c) === v).length, c: hand.find(c => valueOf(c) === v), x: this.W / 2 + (k - (values.length - 1) / 2) * gap, y: 92 }))
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.hold || pl !== this.s.turn) return
    const l = this.lp(x, y, pl), pile = this.piles(pl).findLast(p => Math.abs(p.x - l.x) < 26 && Math.abs(p.y - l.y) < 38)
    if (!pile) return
    const was = this.s.books
    this.s = rules.ask(this.s, pile.v)
    const { v, got, lucky } = this.s.said, book = this.s.books.some((b, p) => b > was[p])
    sfx(got || lucky ? 'cheer' : 'splash')
    buzz(8)
    this.pop(`Any ${NAMES[v]}?`, { players: PLAYERS, size: 28, color: C.white, hold: 0.5 })
    // A pause between two turns, so that nobody sees the other hand.
    this.hold = true
    this.turn = -1
    this.after(0.9, () => this.pop(`${got ? `Yes, ${got}!` : lucky ? 'Fished one!' : 'Go fish!'}${book ? ' A book!' : ''}`, { players: PLAYERS, size: 32, color: C.yellow, hold: 0.5 }))
    this.after(2, () => {
      const won = rules.winner(this.s)
      if (won !== null) return this.finish(won < 0 ? null : won)
      this.hold = false
      this.turn = this.s.turn
    })
  }

  draw(ctx) {
    const s = this.s
    if (s.deck.length) {
      for (const d of [6, 3, 0]) this.card(ctx, this.w / 2 - d, this.midY - d, 0, 0, false)
      label(ctx, `${s.deck.length}`, this.w / 2, this.midY, 22, {})
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), mine = pl === s.turn && !this.hold && !this.over
      for (const pile of this.piles(pl)) {
        const p = this.sp(pile.x, pile.y, pl), b = this.sp(pile.x + 15, pile.y + 33, pl)
        this.card(ctx, p.x, p.y, pile.c, a, mine || this.over)
        if ((mine || this.over) && pile.n > 1) (disc(ctx, b.x, b.y, 11, C.yellow, 3, false), label(ctx, `${pile.n}`, b.x, b.y, 14, { angle: a }))
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Books: you ${s.books[pl]} · them ${s.books[1 - pl]} · they hold ${s.hands[1 - pl].length} cards`, t.x, t.y, 15, { angle: a })
      if (mine) { const q = this.sp(this.W / 2, 160, pl); label(ctx, 'What do you ask for?', q.x, q.y, 18, { angle: a }) }
    }
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
  }
}
