// Pişti (rules in rules/pishti.js). Cards are drawn as in Scopa (games/scopa.js); only the player whose turn it is sees their
// hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/pishti.js'

export class Pishti extends Scopa {
  get hint() { return 'Match the top card to take the pile, an 8 takes anything · take a lone card for a pişti, ten points · first to 31' }

  deal() {
    this.s = rules.round(this.first)
    this.turn = this.s.turn
    this.show = null
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) return
    const l = this.lp(x, y, pl), hand = s.hands[pl], c = hand.find((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < 30 && Math.abs(p.y - l.y) < 40 })
    if (c === undefined) return
    this.s = rules.play(s, c)
    this.turn = this.s.turn
    sfx(this.s.got ? 'pop' : 'tap')
    buzz(this.s.got ? 12 : 6)
    if (this.s.hit) (sfx('cheer'), this.pop('Pişti!', { size: 46, color: C.yellow, hold: 0.5 }))
    else if (this.s.got) this.pop(`+${this.s.got + 1} cards`, { players: [pl], size: 28, color: C.white, hold: 0.1 })
    if (!this.s.done) return
    this.show = rules.score(this.s)
    this.total = this.total.map((t, p) => t + this.show[p])
    this.turn = -1
    this.after(4, () => {
      const w = rules.winner(this.total)
      if (w !== null) return this.finish(w)
      this.first = 1 - this.first
      this.deal()
    })
  }

  draw(ctx) {
    const s = this.s, sh = this.show
    // Older cards peep out from under the top one.
    s.pile.slice(0, 4).reverse().forEach((c, i, some) => this.card(ctx, this.w / 2 + (some.length - 1 - i) * -9, this.midY + (some.length - 1 - i) * -5, c, this.angle(Math.max(0, s.turn)), true))
    if (s.deck.length) for (const d of [4, 0]) this.card(ctx, this.w / 2 - 130 - d, this.midY - d, 0, 0, false)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !sh && !this.over
      hand.forEach((c, k) => { const p = this.handAt(k, hand.length), q = this.sp(p.x, p.y, pl); this.card(ctx, q.x, q.y, c, a, mine) })
      const t = this.sp(this.W / 2, 22, pl), i = this.sp(this.W / 2, 158, pl), r = this.sp(this.W / 2, 206, pl)
      label(ctx, `You ${this.total[pl]} · them ${this.total[1 - pl]} · first to ${rules.GOAL}`, t.x, t.y, 15, { angle: a })
      label(ctx, `${s.taken[pl].length} cards taken · ${s.pile.length} on the pile · ${s.deck.length} in the deck`, i.x, i.y, 13, { angle: a, alpha: 0.85 })
      if (sh) label(ctx, `+${sh[pl]}${s.pishti[pl] ? `, with ${s.pishti[pl]} pişti` : ''}`, r.x, r.y, 20, { angle: a, fill: C.yellow })
    }
    this.drawTurnBar(ctx, this.over || sh ? -1 : s.turn)
  }
}
