// Palace (rules in rules/palace.js), with the French cards of Sixty-Six. Cards of one rank lie on one heap in the hand.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { RANKS, rank } from '../rules/crazyeights.js'
import { SixtySix } from './sixtysix.js'
import * as rules from '../rules/palace.js'

const order = c => [1, 9].includes(rank(c)) ? 20 + rank(c) : rules.high(c)

export class Palace extends Scene {
  get countdown() { return false }
  get hint() { return 'Play as high or higher · a 2 goes on anything, a 10 burns the pile · cannot play? take it · first out of cards wins' }

  build() {
    this.s = rules.deal(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  card(...a) { SixtySix.prototype.card.apply(this, a) }

  /** The hand as heaps of one rank, low to high, then the twos and tens: { c, n, x, y }. */
  heaps(pl) {
    const by = new Map()
    for (const c of [...this.s.hands[pl]].sort((a, b) => order(a) - order(b))) by.set(rank(c), [...(by.get(rank(c)) ?? []), c])
    const all = [...by.values()], rows = Math.ceil(all.length / 7), per = Math.ceil(all.length / Math.max(1, rows))
    return all.map((l, k) => { const r = Math.floor(k / per), n = Math.min(per, all.length - r * per); return { c: l[0], n: l.length, x: this.W / 2 + ((k % per) - (n - 1) / 2) * 54, y: 160 + r * 80 } })
  }

  slot(k) { return { x: this.W / 2 + (k - 1) * 62, y: 72 } }
  /** The player to move has nothing that fits. */
  get stuck() { return this.live && !this.over && !rules.legal(this.s).length }
  get takeAt() { return { x: this.W / 2, y: this.heaps(this.s.turn).some(h => h.y > 200) ? 302 : 226 } }

  touchDown(id, x, y, pl) {
    const s = this.s, l = this.lp(x, y, pl), near = p => Math.abs(p.x - l.x) < 29 && Math.abs(p.y - l.y) < 39
    if (!this.live || this.over || pl !== s.turn) return
    if (this.stuck) { if (Math.abs(this.takeAt.x - l.x) < 90 && Math.abs(this.takeAt.y - l.y) < 26) this.next(rules.take(s)); return }
    const from = rules.source(s), c = from === 'hands' ? this.heaps(pl).findLast(near)?.c : s[from][pl].find((_, k) => near(this.slot(k)))
    if (c === undefined) return
    if (!rules.legal(s).includes(c)) { buzz(15); return sfx('tick') }
    this.next(rules.play(s, c))
  }

  next(n) {
    const pl = this.s.turn
    this.s = n
    this.turn = n.turn
    buzz(6)
    sfx(n.burnt ? 'boom' : n.took ? 'thud' : 'tap')
    if (n.burnt) this.pop('Burnt! Go on', { players: [pl], size: 32, color: C.yellow, hold: 0.4 })
    if (n.blind !== undefined) this.pop(`A ${RANKS[rank(n.blind)]} does not fit`, { size: 26, color: C.white, hold: 0.6 })
    else if (n.took) this.pop(`${n.took} cards taken`, { size: 26, color: C.white, hold: 0.4 })
    const won = rules.winner(n)
    if (won !== null) this.finish(won < 0 ? null : won)
  }

  draw(ctx) {
    const s = this.s, a = this.angle(s.turn)
    // The last few cards of the pile, and the stock.
    s.pile.slice(-4).forEach((c, k, l) => this.card(ctx, this.w / 2 + (k - l.length + 1) * 17, this.midY, c, a, true))
    if (!s.pile.length) label(ctx, 'Play anything', this.w / 2, this.midY, 17, { angle: a, alpha: 0.8 })
    if (s.pile.length > 1) label(ctx, `${s.pile.length}`, this.w / 2 + 48, this.midY, 18, { angle: a })
    if (s.deck.length) { this.card(ctx, this.w / 2 - 140, this.midY, 0, a, false); label(ctx, `${s.deck.length}`, this.w / 2 - 140, this.midY, 18, { angle: a }) }
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), mine = pl === s.turn && !this.over, from = rules.source(s, pl), ok = mine && this.live ? rules.legal(s) : [], t = this.sp(this.W / 2, 20, pl)
      for (const [k, c] of s.down[pl].entries()) { const q = this.slot(k), p = this.sp(q.x, q.y, pl); this.card(ctx, p.x, p.y, c, ang, this.over, mine && from === 'down') }
      for (const [k, c] of s.up[pl].entries()) { const q = this.slot(k), p = this.sp(q.x + 5, q.y - 5, pl); this.card(ctx, p.x, p.y, c, ang, true, from === 'up' && ok.includes(c)) }
      for (const h of this.heaps(pl)) {
        const p = this.sp(h.x, h.y, pl), up = mine || this.over
        this.card(ctx, p.x, p.y, h.c, ang, up, up && from === 'hands' && ok.includes(h.c))
        if (h.n > 1 && up) { const q = this.sp(h.x + 15, h.y - 26, pl); label(ctx, `×${h.n}`, q.x, q.y, 17, { angle: ang, fill: C.yellow }) }
      }
      label(ctx, `Cards: you ${rules.cards(s, pl)} · them ${rules.cards(s, 1 - pl)}`, t.x, t.y, 15, { angle: ang })
    }
    if (this.stuck) this.button(ctx, 'Take the pile', this.takeAt, s.turn, '#FFB3AB', 170)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
