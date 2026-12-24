// Sixty-Six (rules in rules/sixtysix.js), on the scene of Briscola (games/briscola.js) with the French cards of Crazy Eights.

import { C, box, label } from '../draw.js'
import { RANKS, SUITS, rank, suit } from '../rules/crazyeights.js'
import { Briscola } from './briscola.js'
import * as rules from '../rules/sixtysix.js'

const CW = 50, CH = 72, red = k => k === 1 || k === 2

export class SixtySix extends Briscola {
  get rules() { return rules }
  get hint() { return 'Ace 11, ten 10, king 4, queen 3, jack 2 · lead a king or queen with its partner in hand for 20, in trumps 40 · first to 66' }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * (CW + 8), y: 96 } }

  touchDown(id, x, y, pl) {
    const s = this.s
    super.touchDown(id, x, y, pl)
    if (this.s !== s && this.s.wed) this.pop(`Marriage! +${this.s.wed}`, { size: 30, color: C.yellow, hold: 0.5 })
  }

  card(ctx, x, y, c, a, up, lift = false) {
    ctx.save()
    up = this.slideCard(ctx, up || c ? c : null, x, y, a, up)
    if (lift) ctx.translate(0, -12)
    box(ctx, -CW / 2, -CH / 2, CW, CH, up ? '#FFFDF7' : '#37B26C', { stroke: lift ? '#FFC93D' : C.ink, line: lift ? 4 : 2.5, r: 7 })
    if (up) {
      const fill = red(suit(c)) ? '#E0364F' : C.ink
      label(ctx, RANKS[rank(c)], 0, -15, 22, { fill, outline: null })
      label(ctx, SUITS[suit(c)], 0, 14, 25, { fill, outline: null })
    } else label(ctx, '★', 0, 0, 22, { fill: 'rgba(255,255,255,0.7)', outline: null })
    ctx.restore()
  }

  /** Kings and queens that make a marriage stand a little higher. */
  draw(ctx) {
    super.draw(ctx)
    const s = this.s, pl = s.turn
    if (this.over || this.hold) return
    s.hands[pl].forEach((c, k) => {
      const wed = rules.marriage(s, c), p = this.handAt(k, s.hands[pl].length), q = this.sp(p.x, p.y + 50, pl)
      if (wed) label(ctx, `+${wed}`, q.x, q.y, 17, { angle: this.angle(pl), fill: C.yellow })
    })
  }

  status(pl) {
    const pts = rules.score(this.s)
    return `You ${pts[pl]} · them ${pts[1 - pl]} · trump ${SUITS[this.s.trump]}${this.s.deck.length ? '' : ' · follow suit!'}`
  }

  drawDeck(ctx, a) {
    const s = this.s, x = this.w / 2 - 130, y = this.midY
    if (!s.deck.length) return label(ctx, SUITS[s.trump], x, y, 34, { angle: a, outline: '#FFFDF7', fill: red(s.trump) ? '#E0364F' : C.ink })
    this.card(ctx, x + 14, y, s.deck.at(-1), Math.PI / 2, true)
    if (s.deck.length > 1) this.card(ctx, x - 14, y, 0, a, false)
    label(ctx, `${s.deck.length}`, x - 14, y, 18, { angle: a })
  }
}
