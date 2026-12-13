// Kings in the Corner (rules in rules/kingscorner.js), with the cards of Sixty-Six (games/sixtysix.js). Tap a card, or a whole side pile,
// and then where it goes; with only one place to go it goes there at once.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { SixtySix } from './sixtysix.js'
import * as rules from '../rules/kingscorner.js'

const SPOTS = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]], DONE = { x: 318, y: 178 }

export class KingsCorner extends Scene {
  get countdown() { return false }
  get hint() { return 'One lower and the other colour · kings to the corners, anything to an empty side · piles may move · first without cards' }

  build() {
    this.deals = [0, 0]
    this.deal(Math.random() < 0.5 ? 0 : 1)
  }

  deal(first) {
    this.first = first
    this.go(rules.deal(first))
  }

  go(s) {
    this.s = s
    this.pick = null
    const w = rules.winner(s)
    this.turn = w === null ? s.turn : -1
    if (w === null) return
    if (w >= 0) this.deals[w]++
    sfx('cheer')
    if (w >= 0 && this.deals[w] === rules.DEALS) return this.finish(w)
    this.pop(w < 0 ? 'Nobody wins this one' : 'Deal won!', { players: w < 0 ? PLAYERS : [w], size: 32, color: w < 0 ? C.white : PLAYER_COLOR[w], hold: 1 })
    this.after(2.6, () => this.deal(1 - this.first))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  card(...a) { SixtySix.prototype.card.apply(this, a) }
  sorted(pl) { return [...this.s.hands[pl]].sort((a, b) => (a % 13) - (b % 13) || a - b) }
  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * Math.min(52, 316 / Math.max(1, n - 1)), y: 92 } }
  /** Pile i on the screen. */
  spot(i) { const [x, y] = SPOTS[i]; return { x: this.w / 2 + x * 74, y: this.midY + y * 106 } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.turn < 0) return
    // The piles lie in the middle: a tap there counts for whoever is to move.
    const i = s.piles.findIndex((_, k) => { const p = this.spot(k); return Math.abs(p.x - x) < 33 && Math.abs(p.y - y) < 50 })
    if (i >= 0) {
      if (this.pick !== null && this.where().includes(i)) return this.send(i)
      return this.choose({ pile: i }, rules.moves(s, i))
    }
    if (pl !== s.turn) return
    const l = this.lp(x, y, pl), hand = this.sorted(pl)
    if (Math.abs(l.x - DONE.x) < 52 && Math.abs(l.y - DONE.y) < 25) { sfx('tick'); return this.go(rules.done(s)) }
    const k = hand.findLastIndex((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < 27 && Math.abs(p.y - l.y) < 42 })
    if (k >= 0) this.choose({ card: hand[k] }, rules.targets(s, hand[k]))
  }

  where() { return this.pick.card === undefined ? rules.moves(this.s, this.pick.pile) : rules.targets(this.s, this.pick.card) }

  choose(pick, at) {
    if (!at.length) { this.pick = null; sfx('tick'); return buzz(15) }
    this.pick = pick
    if (at.length === 1) return this.send(at[0])
    sfx('tick')
  }

  send(i) {
    const { card, pile } = this.pick
    sfx('tap')
    buzz(7)
    this.go(card === undefined ? rules.move(this.s, pile, i) : rules.play(this.s, card, i))
  }

  draw(ctx) {
    const s = this.s, face = this.angle(s.turn), down = Math.cos(face), at = this.pick ? this.where() : []
    for (const k of [4, 2, 0]) if (s.deck.length > k) this.card(ctx, this.w / 2 - k, this.midY - k, 0, 0, false)
    if (s.deck.length) label(ctx, `${s.deck.length}`, this.w / 2, this.midY + 23 * down, 15, { angle: face })
    s.piles.forEach((p, i) => {
      const q = this.spot(i)
      if (at.includes(i)) box(ctx, q.x - 31, q.y - 48, 62, 96, '#FFC93D', { r: 10 })
      else if (!p.length) box(ctx, q.x - 25, q.y - 36, 50, 72, 'rgba(36,33,59,0.16)', { r: 8 })
      if (!p.length) return i > 3 && label(ctx, '♚', q.x, q.y, 28, { angle: face, fill: 'rgba(36,33,59,0.35)', outline: null })
      // The first card peeps out behind the last one.
      if (p.length > 1) this.card(ctx, q.x, q.y - 13 * down, p[0], face, true)
      this.card(ctx, q.x, q.y + (p.length > 1 ? 13 * down : 0), p.at(-1), face, true, this.pick?.pile === i)
    })
    for (const pl of PLAYERS) {
      const a = this.angle(pl), hand = this.sorted(pl), mine = pl === s.turn && this.turn >= 0 && !this.over, t = this.sp(this.W / 2, 30, pl), m = this.sp(126, DONE.y, pl)
      hand.forEach((c, k) => { const q = this.handAt(k, hand.length), p = this.sp(q.x, q.y, pl); this.card(ctx, p.x, p.y, c, a, mine, mine && this.pick?.card === c) })
      label(ctx, `${hand.length} cards · them ${s.hands[1 - pl].length} · deals ${this.deals[pl]} – ${this.deals[1 - pl]}`, t.x, t.y, 15, { angle: a })
      if (!mine) continue
      label(ctx, this.pick ? 'Where does it go?' : 'Play cards, then', m.x, m.y, 18, { angle: a, fill: C.yellow })
      this.button(ctx, 'Done', DONE, pl, '#FFC93D', 92)
    }
    this.drawTurnBar(ctx, this.over || this.turn < 0 ? -1 : s.turn)
  }
}
