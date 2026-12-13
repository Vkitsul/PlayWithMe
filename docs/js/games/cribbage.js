// Cribbage (rules in rules/cribbage.js), with the cards of Sixty-Six (games/sixtysix.js). Only the player whose turn it is sees their
// cards; at the end every hand is laid out and counted.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { SixtySix } from './sixtysix.js'
import * as rules from '../rules/cribbage.js'

export class Cribbage extends Scene {
  get countdown() { return false }
  get hint() { return 'Put two cards in the dealer’s crib · lay cards up to 31: score fifteens, pairs and runs · then the hands count · first to 61' }

  build() {
    this.s = rules.deal(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  card(...a) { SixtySix.prototype.card.apply(this, a) }
  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * 58, y: 96 } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.hold || pl !== s.turn || s.phase === 'show') return
    const l = this.lp(x, y, pl), hand = s.hands[pl], k = hand.findIndex((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < 29 && Math.abs(p.y - l.y) < 40 })
    if (k < 0) return
    if (!rules.legal(s).includes(hand[k])) { sfx('tick'); return buzz(15) }
    const n = rules.play(s, hand[k])
    sfx('tap')
    buzz(6)
    // The last card of a count stays in sight for a moment.
    if (s.phase === 'play' && !n.count || n.phase === 'show') {
      this.hold = true
      this.turn = -1
      this.s = { ...n, run: [...s.run, hand[k]], count: s.count + rules.value(hand[k]), phase: 'play' }
      this.cheer(n)
      return this.after(1.3, () => { this.hold = false; this.go(n) })
    }
    this.cheer(n)
    this.go(n)
  }

  cheer({ news }) {
    if (!news.length) return
    sfx('pop')
    const pl = news[0].pl
    this.pop(`${news.map(e => e.name).join(', ')} +${news.filter(e => e.pl === pl).reduce((t, e) => t + e.p, 0)}`, { players: [pl], size: news.length > 1 ? 24 : 30, color: C.yellow, hold: 0.5 })
  }

  go(n) {
    this.s = n
    this.turn = n.turn
    const w = rules.winner(n)
    if (w !== null) { this.turn = -1; return this.finish(w) }
    if (n.phase === 'show') { this.turn = -1; this.after(0.4, () => this.tell()) }
  }

  /** Count the three hands one by one, then deal again. */
  tell() {
    this.s = rules.show(this.s)
    sfx(this.s.tally.sum > 7 ? 'cheer' : 'pop')
    const w = rules.winner(this.s)
    this.after(3.2, () => {
      if (w !== null) return this.finish(w)
      if (this.s.shown < 3) return this.tell()
      this.s = rules.deal(1 - this.s.dealer, Math.random, this.s.points)
      this.turn = this.s.turn
    })
  }

  draw(ctx) {
    const s = this.s, show = s.phase === 'show', face = this.angle(show && s.tally ? s.tally.pl : Math.max(0, s.turn)), dir = Math.cos(face), mid = this.w / 2, put = (c, k, n, gap = 34) => this.card(ctx, mid + dir * (k - (n - 1) / 2) * gap, this.midY, c, face, true)
    if (show) {
      if (s.tally) [...s.tally.four, s.cut].forEach((c, k) => this.card(ctx, mid + dir * (k * 56 - 124 + (k > 3 ? 16 : 0)), this.midY, c, face, true, k > 3))
    } else {
      s.run.forEach((c, k) => put(c, k, s.run.length + 3))
      // The cut card on the deck, at the dealer's end of the middle line.
      const x = mid + dir * 150
      this.card(ctx, x + 3, this.midY + 3, 0, 0, false)
      this.card(ctx, x, this.midY, s.cut, face, s.phase === 'play')
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !show && !this.over && !this.hold, ok = mine ? rules.legal(s) : [], at = (x, y) => this.sp(x, y, pl), t = at(this.W / 2, 24), m = at(this.W / 2, 160), u = at(this.W / 2, 205)
      hand.forEach((c, k) => {
        const q = this.handAt(k, hand.length), p = at(q.x, q.y)
        ctx.save()
        if (mine && !ok.includes(c)) ctx.globalAlpha = 0.55
        this.card(ctx, p.x, p.y, c, a, mine)
        ctx.restore()
      })
      label(ctx, `You ${Math.min(s.points[pl], rules.GOAL)} · them ${Math.min(s.points[1 - pl], rules.GOAL)} · first to ${rules.GOAL}`, t.x, t.y, 15, { angle: a })
      if (show && s.tally) {
        const { pl: who, crib, why, sum } = s.tally
        label(ctx, `${who === pl ? 'Your' : 'Their'} ${crib ? 'crib' : 'hand'}: ${sum}`, m.x, m.y, 24, { angle: a, fill: C.yellow })
        label(ctx, why.map(([n, p]) => `${n} ${p}`).join(' · ') || 'nothing', u.x, u.y, 16, { angle: a })
      } else if (!show) {
        const crib = s.dealer === pl ? 'your' : 'their'
        label(ctx, mine ? (s.phase === 'crib' ? `Two cards for ${crib} crib: ${hand.length - 4} to go` : 'Lay a card') : '', m.x, m.y, 18, { angle: a, fill: C.yellow })
        label(ctx, s.phase === 'play' ? `Count ${s.count}` : '', u.x, u.y, 24, { angle: a })
        const d = at(this.W - 46, 205)
        if (s.dealer === pl) label(ctx, 'Dealer', d.x, d.y, 14, { angle: a, alpha: 0.85 })
      }
    }
    this.drawTurnBar(ctx, this.over || show || this.hold ? -1 : s.turn)
  }
}
