// Gin Rummy (rules in rules/ginrummy.js). On your turn tap the deck or the face-up pile to draw, then tap a card to
// throw it away. With 10 or less deadwood you are asked whether to knock. Cards are drawn as in Scopa
// (games/scopa.js); only the player whose turn it is sees their hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/ginrummy.js'

export class GinRummy extends Scopa {
  get hint() { return 'Draw, then throw one away · make sets and runs · knock with 10 or less left over' }

  build() {
    this.total = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.deal()
  }

  deal() {
    this.s = rules.deal(this.first)
    this.turn = this.s.turn
    this.pick = null
    this.chosen = []
    this.show = null
  }

  sorted(pl) { return [...this.s.hands[pl]].sort((a, b) => a - b) }

  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * Math.min(33, 330 / Math.max(1, n - 1)), y: 90 } }

  /** The deck and the pile, in screen space. */
  heap(which) { return { x: this.w / 2 + (which === 'stock' ? -40 : 40), y: this.midY } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show) return
    // The deck and the pile sit across the middle: a tap on them counts from either half.
    if (s.phase === 'draw') {
      for (const which of ['stock', 'pile']) {
        const p = this.heap(which)
        if (Math.abs(p.x - x) < 30 && Math.abs(p.y - y) < 40 && (which === 'stock' ? s.stock.length : s.pile.length)) {
          this.s = rules.draw(s, which)
          sfx('tap')
          return buzz(6)
        }
      }
      return
    }
    if (pl !== s.turn) return
    const l = this.lp(x, y, pl)
    if (s.phase === 'knock') {
      if (Math.abs(l.y - 200) > 24) return
      if (Math.abs(l.x - (this.W / 2 - 80)) < 70) return this.settle(rules.decide(s, true))
      if (Math.abs(l.x - (this.W / 2 + 80)) < 70) {
        this.s = rules.decide(s, false)
        this.turn = this.s.turn
        return sfx('tick')
      }
      return
    }
    const hand = this.sorted(pl)
    let k = -1
    for (let j = hand.length - 1; j >= 0; j--) {
      const p = this.handAt(j, hand.length)
      if (Math.abs(p.x - l.x) < 25 && Math.abs(p.y - l.y) < 36) { k = j; break }
    }
    if (k < 0) return
    if (hand[k] === s.took) {
      buzz(15)
      return sfx('tick')
    }
    this.s = rules.discard(s, hand[k])
    sfx('tap')
    buzz(6)
    if (this.s.phase === 'over') return this.settle(this.s)
    this.turn = this.s.turn
  }

  /** A hand is over: show both hands and the points, then deal again or finish. */
  settle(s) {
    this.s = s
    this.show = true
    this.turn = -1
    const r = s.result
    if (r.pl !== null) this.total[r.pl] += r.points
    sfx(r.why === 'gin' ? 'cheer' : 'pop')
    this.pop(r.pl === null ? 'Stock ran out · no score' : `${{ gin: 'Gin!', knock: 'Knock', undercut: 'Undercut!' }[r.why]} +${r.points}`, { players: r.pl === null ? PLAYERS : [r.pl], size: 30, color: C.yellow, hold: 1.4 })
    this.after(4.5, () => {
      const w = this.total.findIndex(t => t >= rules.GOAL)
      if (w >= 0) return this.finish(this.total[0] === this.total[1] ? null : this.total[0] > this.total[1] ? 0 : 1)
      this.first = 1 - this.first
      this.deal()
    })
  }

  draw(ctx) {
    const s = this.s, a = this.angle(Math.max(0, s.turn)), st = this.heap('stock'), pi = this.heap('pile')
    if (s.stock.length) {
      this.card(ctx, st.x, st.y, 0, a, false, s.phase === 'draw' && !this.show)
      label(ctx, String(s.stock.length), st.x, st.y, 16, {})
    }
    if (s.pile.length) this.card(ctx, pi.x, pi.y, s.pile.at(-1), a, true, s.phase === 'draw' && !this.show)
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = this.sorted(pl), mine = pl === s.turn && !this.show, up = mine || this.show
      const dead = up ? new Set(rules.best(s.hands[pl]).dead) : new Set()
      hand.forEach((c, k) => {
        const p = this.handAt(k, hand.length), q = this.sp(p.x, p.y + (up && !dead.has(c) ? 10 : 0), pl)
        this.card(ctx, q.x, q.y, c, ang, up, mine && c === s.took)
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.total[pl]} · them ${this.total[1 - pl]} · first to ${rules.GOAL}`, t.x, t.y, 15, { angle: ang })
      if (up) {
        const d = this.sp(this.W / 2, 150, pl)
        label(ctx, `Deadwood ${rules.points([...dead])} · melds sit higher`, d.x, d.y, 14, { angle: ang, fill: PLAYER_COLOR[pl] })
      }
      if (mine && s.phase === 'knock') {
        this.button(ctx, 'Knock', { x: this.W / 2 - 80, y: 200 }, pl, '#FFC93D', 130)
        this.button(ctx, 'Play on', { x: this.W / 2 + 80, y: 200 }, pl, '#FFFDF7', 130)
      } else if (mine) {
        const h = this.sp(this.W / 2, 200, pl)
        label(ctx, s.phase === 'draw' ? 'Draw from the deck or the pile' : 'Tap a card to throw it away', h.x, h.y, 16, { angle: ang, fill: C.yellow })
      }
    }
    this.drawTurnBar(ctx, this.over || this.show ? -1 : s.turn)
  }
}
