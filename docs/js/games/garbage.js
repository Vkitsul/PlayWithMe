// Garbage (rules in rules/garbage.js), with the cards of Sixty-Six (games/sixtysix.js). A card that has no place goes to the pile by
// itself.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { SixtySix } from './sixtysix.js'
import * as rules from '../rules/garbage.js'

export class Garbage extends Scene {
  get countdown() { return false }
  get hint() { return 'Put ace to ten in their places and go on with the card underneath · jacks go anywhere · first to win two deals' }

  build() {
    this.deals = [0, 0]
    this.deal(Math.random() < 0.5 ? 0 : 1)
  }

  deal(first) {
    this.first = first
    this.s = rules.deal(first, this.deals.map(n => rules.PLACES - 2 * n))
    this.turn = first
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  card(...a) { SixtySix.prototype.card.apply(this, a) }
  /** Place i, ace on the left; the first five lie nearer the middle. */
  cell(i) { return { x: this.W / 2 + ((i % 5) - 2) * 62, y: i < 5 ? 178 : 94 } }
  spot(k) { return { x: this.w / 2 + (k === 'deck' ? -70 : 70), y: this.midY } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || s.done || this.hold) return
    if (s.held === null) {
      // The two piles lie on the middle line: a tap there counts for whoever is to move.
      const from = ['deck', 'pile'].find(k => Math.abs(this.spot(k).x - x) < 34 && Math.abs(this.midY - y) < 44)
      if (from === 'deck' || (from && rules.canTake(s))) this.act(rules.draw(s, from), 'tap')
      return
    }
    const l = this.lp(x, y, s.turn), i = s.grid[s.turn].findIndex((_, k) => { const q = this.cell(k); return Math.abs(q.x - l.x) < 31 && Math.abs(q.y - l.y) < 42 })
    if (i >= 0 && rules.places(s, s.held).includes(i)) this.act(rules.put(s, i), 'pop')
  }

  act(to, sound) {
    this.s = to
    sfx(sound)
    buzz(6)
    if (to.done) return this.full(to.turn)
    if (rules.places(to, to.held).length) return
    this.hold = true
    this.after(0.9, () => {
      this.hold = false
      this.s = rules.toss(this.s)
      this.turn = this.s.turn
      sfx('thud')
    })
  }

  full(pl) {
    this.deals[pl]++
    this.turn = -1
    sfx('cheer')
    if (this.deals[pl] === rules.DEALS) return this.finish(pl)
    this.pop('All in place!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 1 })
    this.after(2.6, () => this.deal(1 - this.first))
  }

  draw(ctx) {
    const s = this.s, d = this.spot('deck'), p = this.spot('pile'), face = this.angle(s.turn), ok = s.held === null || s.done ? [] : rules.places(s, s.held)
    for (const k of [6, 3, 0]) if (s.deck.length > k) this.card(ctx, d.x - k, d.y - k, 0, 0, false)
    if (s.pile.length) this.card(ctx, p.x, p.y, s.pile.at(-1), face, true, false)
    if (s.held !== null && !s.done) this.card(ctx, this.w / 2, this.midY, s.held, face, true, true)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), mine = pl === s.turn && !s.done && !this.over
      s.grid[pl].forEach((g, i) => {
        const q = this.cell(i), c = this.sp(q.x, q.y, pl)
        if (mine && ok.includes(i)) box(ctx, c.x - 30, c.y - 41, 60, 82, '#FFC93D', { r: 10 })
        this.card(ctx, c.x, c.y, g.c, a, g.up)
        if (!g.up) { const n = this.sp(q.x, q.y - 24, pl); label(ctx, i ? `${i + 1}` : 'A', n.x, n.y, 15, { angle: a }) }
      })
      const t = this.sp(this.W / 2, 32, pl), m = this.sp(this.W / 2, 240, pl), left = k => s.grid[k].filter(g => !g.up).length
      label(ctx, `${left(pl)} to fill · them ${left(1 - pl)} · deals ${this.deals[pl]} – ${this.deals[1 - pl]}`, t.x, t.y, 15, { angle: a })
      const text = !mine ? '' : s.held === null ? (rules.canTake(s) ? 'Take from the deck or the pile' : 'Take from the deck') : ok.length > 1 ? 'A jack! Put it anywhere' : ok.length ? 'Put it in its place' : 'Garbage!'
      if (text) label(ctx, text, m.x, m.y, 18, { angle: a, fill: C.yellow })
    }
    this.drawTurnBar(ctx, this.over || s.done ? -1 : s.turn)
  }
}
