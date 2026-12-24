// Crazy Eights (rules in rules/crazyeights.js): match the suit or the rank, eights are wild; empty your hand first.
// Your cards are face up only on your own turn.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { SUITS, RANKS, EIGHT, deal, fits, draw, suit, rank } from '../rules/crazyeights.js'

const RED = [1, 2]

export class CrazyEights extends Scene {
  get countdown() { return false }
  get hint() { return 'Match the suit or the number · an 8 is wild and picks the suit · tap the deck to draw, then play or pass' }

  build() {
    this.g = deal()
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.drew = false
    this.choosing = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  get cw() { return 46 }
  /** Card k of a hand of n, in its owner's coordinates. */
  cardAt(k, n) {
    const step = Math.min(this.cw + 4, (this.W - 30 - this.cw) / Math.max(1, n - 1))
    return { x: this.W / 2 + (k - (n - 1) / 2) * step, y: 150 }
  }
  deckAt() { return { x: this.w / 2 - 40, y: this.midY } }
  pileAt() { return { x: this.w / 2 + 40, y: this.midY } }
  passAt() { return { x: this.W / 2, y: 80 } }
  suitAt(k) { return { x: this.W / 2 + (k - 1.5) * 64, y: 240 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || pl !== this.turn) return
    const l = this.lp(x, y, pl), hand = this.g.hands[pl], top = this.g.pile.at(-1)
    if (this.choosing !== null) {
      const k = SUITS.findIndex((_, j) => Math.hypot(this.suitAt(j).x - l.x, this.suitAt(j).y - l.y) < 30)
      if (k >= 0) {
        this.g.want = k
        this.choosing = null
        this.next()
      }
      return
    }
    const d = this.deckAt()
    if (!this.drew && Math.abs(x - d.x) < 32 && Math.abs(y - d.y) < 44) {
      const n = draw(this.g, pl)
      this.drew = true
      sfx('tap')
      if (n === null) this.next()
      return
    }
    const ps = this.passAt()
    if (this.drew && Math.abs(l.x - ps.x) < 60 && Math.abs(l.y - ps.y) < 24) return this.next()
    // The last card under the finger wins, as later cards lie on top.
    let k = -1
    hand.forEach((_, j) => { const c = this.cardAt(j, hand.length); if (Math.abs(c.x - l.x) < this.cw / 2 && Math.abs(c.y - l.y) < 34) k = j })
    if (k < 0) return
    const card = hand[k]
    if (!fits(card, top, this.g.want)) {
      sfx('thud')
      return buzz(20)
    }
    hand.splice(k, 1)
    this.g.pile.push(card)
    this.g.want = suit(card)
    sfx('pop')
    buzz(8)
    if (!hand.length) {
      sfx('cheer')
      return this.finish(pl)
    }
    if (rank(card) === EIGHT) this.choosing = pl
    else this.next()
  }

  next() {
    this.turn = 1 - this.turn
    this.drew = false
  }

  tabletop(ctx, theme) {
    super.tabletop(ctx, theme)
    this.feltMat(ctx, this.H - 150)
  }

  card(ctx, x, y, n, a, up) {
    ctx.save()
    up = this.slideCard(ctx, up || n ? n : null, x, y, a, up)
    box(ctx, -this.cw / 2, -32, this.cw, 64, up ? '#FFFDF7' : '#4FB4FF', { stroke: C.ink, line: 2.5, r: 7 })
    if (up) {
      const color = RED.includes(suit(n)) ? '#E0364F' : C.ink
      label(ctx, RANKS[rank(n)], 0, -12, 18, { fill: color, outline: null })
      label(ctx, SUITS[suit(n)], 0, 12, 20, { fill: color, outline: null })
    } else label(ctx, '★', 0, 0, 20, { fill: 'rgba(255,255,255,0.7)', outline: null })
    ctx.restore()
  }

  draw(ctx) {
    const top = this.g.pile.at(-1), d = this.deckAt(), p = this.pileAt()
    if (this.g.deck.length) this.card(ctx, d.x, d.y, 0, 0, false)
    this.card(ctx, p.x, p.y, top, this.angle(this.turn), true)
    if (rank(top) === EIGHT) label(ctx, SUITS[this.g.want], p.x + 40, p.y, 26, { fill: RED.includes(this.g.want) ? '#E0364F' : C.ink })
    for (const pl of PLAYERS) {
      const hand = this.g.hands[pl], a = this.angle(pl), mine = pl === this.turn || this.over
      hand.forEach((n, k) => {
        const c = this.cardAt(k, hand.length), q = this.sp(c.x, c.y + (mine && fits(n, top, this.g.want) && !this.over ? 8 : 0), pl)
        this.card(ctx, q.x, q.y, n, a, mine)
      })
      if (pl !== this.turn || this.over) continue
      if (this.choosing === pl) SUITS.forEach((s, k) => {
        const q = this.suitAt(k)
        this.button(ctx, s, q, pl, '#FFFDF7', 52)
      })
      else if (this.drew) this.button(ctx, 'Pass', this.passAt(), pl, '#DDD', 100)
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, this.choosing !== null ? 'Pick a suit' : this.drew ? 'Play a card or pass' : 'Play a card or draw')
  }
}
