// Briscola (rules in rules/briscola.js). Tap a card to play it. Cards are drawn as in Scopa (games/scopa.js); only the
// player whose turn it is sees their hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Scopa } from './scopa.js'
import { SUITS, suitOf } from '../rules/scopa.js'
import * as rules from '../rules/briscola.js'

export class Briscola extends Scopa {
  get rules() { return rules }
  get hint() { return 'Play a card · the higher trump takes the trick, else the higher card of the suit led · over 60 points wins' }

  build() {
    this.s = this.rules.deal(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.hold = null
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.hold || pl !== s.turn) return
    const l = this.lp(x, y, pl), hand = s.hands[pl]
    const k = hand.findLastIndex((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < 29 && Math.abs(p.y - l.y) < 36 })
    if (k < 0) return
    if (!this.rules.legal(s).includes(hand[k])) {
      buzz(15)
      return sfx('tick')
    }
    this.s = this.rules.play(s, hand[k])
    sfx('tap')
    buzz(6)
    if (!this.s.last || this.s.last === s.last) return (this.turn = this.s.turn)
    // A trick just closed: leave both cards on the table for a moment.
    const { trick, w } = this.s.last
    this.hold = { trick, w }
    this.turn = -1
    this.after(1.1, () => {
      this.hold = null
      this.sweepUp(trick.map((q, k) => ({ c: q.c, at: this.trickAt(q, k) })), w, 0)
      sfx(this.rules.sum(trick.map(t => t.c)) >= 10 ? 'cheer' : 'pop')
      const won = this.rules.winner(this.s)
      if (won === null) return (this.turn = this.s.turn)
      const pts = this.rules.score(this.s)
      this.pop(`${pts[0]} – ${pts[1]}`, { players: PLAYERS, size: 40, color: C.yellow, hold: 1 })
      this.finish(won < 0 ? null : won)
    })
  }

  trickAt(t, k) { return { x: this.w / 2 + (k ? 30 : -30), y: this.midY + (t.pl ? -12 : 12) } }

  draw(ctx) {
    const s = this.s, shown = this.hold ? this.hold.trick : s.trick, a = this.angle(Math.max(0, s.lead))
    shown.forEach((t, k) => {
      const p = this.trickAt(t, k)
      this.card(ctx, p.x, p.y, t.c, this.angle(t.pl), true, this.hold && this.hold.w === t.pl)
    })
    this.drawSwept(ctx)
    this.drawDeck(ctx, a)
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !this.hold && !this.over
      hand.forEach((c, k) => {
        const p = this.handAt(k, hand.length), q = this.sp(p.x, p.y, pl)
        this.card(ctx, q.x, q.y, c, ang, mine || this.over)
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, this.status(pl), t.x, t.y, 15, { angle: ang })
    }
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
  }

  status(pl) { return `${this.s.won[pl].length / 2} tricks · trump ${SUITS[suitOf(this.s.trump)]}` }

  /** The trump card, and the deck on it. */
  drawDeck(ctx, a) {
    const s = this.s, tx = this.w / 2 - 130, ty = this.midY
    if (s.deck.length) {
      this.card(ctx, tx + 14, ty, s.trump, Math.PI / 2, true)
      if (s.deck.length > 1) this.card(ctx, tx - 14, ty, 0, a, false)
      label(ctx, String(s.deck.length), tx - 14, ty, 18, {})
    } else label(ctx, `Trump: ${SUITS[suitOf(s.trump)]}`, tx, ty, 14, { angle: a })
  }
}
