// Sevens (rules in rules/sevens.js). Tap a card to play it; with nothing to play you pass on your own. Cards are
// drawn as in Scopa (games/scopa.js); only the player whose turn it is sees their hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import { card, suitOf, valueOf } from '../rules/scopa.js'
import * as rules from '../rules/sevens.js'

const GAP = 36

export class Sevens extends Scopa {
  feltMat(ctx) { super.feltMat(ctx, 166) }
  get hint() { return 'Play next to the cards on the table: each suit grows from its seven, up and down · first to empty your hand' }

  build() {
    this.s = rules.deal()
    this.turn = this.s.turn
    this.passing = false
  }

  /** Card k of a hand, two rows of ten, in the owner's coordinates. */
  slotOf(k, n) {
    const row = k < 10 ? 0 : 1, inRow = row ? n - 10 : Math.min(n, 10)
    return { x: this.W / 2 + ((k % 10) - (inRow - 1) / 2) * GAP, y: row ? 140 : 62 }
  }

  sorted(pl) { return [...this.s.hands[pl]].sort((a, b) => a - b) }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.passing || pl !== this.s.turn) return
    const hand = this.sorted(pl), l = this.lp(x, y, pl)
    // Later cards lie on top, so look from the end.
    let k = -1
    for (let j = hand.length - 1; j >= 0; j--) {
      const p = this.slotOf(j, hand.length)
      if (l.x > p.x - 25 && l.x < p.x + 25 && Math.abs(p.y - l.y) < 36) { k = j; break }
    }
    if (k < 0) return
    if (!rules.moves(this.s).includes(hand[k])) {
      buzz(15)
      return sfx('tick')
    }
    this.s = rules.play(this.s, hand[k])
    sfx('tap')
    buzz(6)
    this.next()
  }

  next() {
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
    if (rules.moves(this.s).length) return
    // Nothing to play: say so, then pass.
    this.passing = true
    this.pop('No card to play · pass', { players: [this.s.turn], size: 24, color: C.white, hold: 0.6 })
    this.after(1.2, () => {
      this.passing = false
      this.s = rules.play(this.s, null)
      this.next()
    })
  }

  draw(ctx) {
    const s = this.s, a = this.angle(s.turn), legal = this.over ? [] : rules.moves(s)
    s.rows.forEach((row, k) => {
      const y = this.midY + (k - 1.5) * 64
      if (!row) return label(ctx, '·', this.w / 2, y, 20, { alpha: 0.4 })
      for (let v = row.lo; v <= row.hi; v++) this.card(ctx, this.w / 2 + (v - 5.5) * 34 * (s.turn ? -1 : 1), y, card(k, v), a, true)
    })
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = this.sorted(pl), mine = pl === s.turn && !this.passing && !this.over
      hand.forEach((c, k) => {
        const l = this.slotOf(k, hand.length), q = this.sp(l.x, l.y, pl)
        this.card(ctx, q.x, q.y, c, ang, mine || this.over, mine && legal.includes(c))
      })
      const t = this.sp(this.W / 2, 200, pl)
      label(ctx, `${hand.length} cards left · them ${s.hands[1 - pl].length}`, t.x, t.y, 15, { angle: ang, fill: PLAYER_COLOR[pl] })
    }
    this.drawTurnBar(ctx, this.over || this.passing ? -1 : s.turn)
  }
}
