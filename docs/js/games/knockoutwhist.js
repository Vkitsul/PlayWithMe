// Knockout Whist (rules in rules/knockoutwhist.js), on the scene of Écarté (games/ecarte.js).

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { SUITS } from '../rules/crazyeights.js'
import { Ecarte } from './ecarte.js'
import * as rules from '../rules/knockoutwhist.js'

const red = k => k === 1 || k === 2

export class KnockoutWhist extends Ecarte {
  get rules() { return rules }
  get hint() { return 'Seven hands, each a card shorter · follow suit, ace high · who wins a hand names the next trumps · most hands win' }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }
  king() {}

  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * 53, y: 96 } }
  suitAt(k) { return { x: this.W / 2 + (k - 1.5) * 62, y: 182 } }

  /** The winner of the last hand still has to name the trumps. */
  get naming() { return this.s.trump < 0 && !this.hold && !this.over }

  touchDown(id, x, y, pl) {
    if (!this.live || !this.naming) return super.touchDown(id, x, y, pl)
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.hypot(this.suitAt(k).x - l.x, this.suitAt(k).y - l.y) < 31)
    if (pl !== this.s.turn || k === undefined) return
    this.s = rules.name(this.s, k)
    sfx('pop')
    buzz(8)
    this.pop(`${SUITS[k]} trumps`, { size: 34, color: C.white, hold: 0.4 })
  }

  news({ best, tricks }) {
    if (best < 0) return this.pop('A tie: nobody’s hand', { size: 26, color: C.white, hold: 0.6 })
    this.pop(`Hand won, ${tricks[best]} – ${tricks[1 - best]}`, { players: [best], size: 28, color: C.yellow, hold: 0.6 })
  }

  draw(ctx) {
    super.draw(ctx)
    if (!this.naming || !this.live) return
    const pl = this.s.turn, a = this.angle(pl), t = this.sp(this.W / 2, 226, pl), w = this.sp(this.W / 2, 160, 1 - pl)
    for (const k of [0, 1, 2, 3]) {
      const q = this.suitAt(k), p = this.sp(q.x, q.y, pl)
      box(ctx, p.x - 26, p.y - 26, 52, 52, '#FFFDF7', { stroke: C.ink, line: 4, r: 12 })
      label(ctx, SUITS[k], p.x, p.y, 33, { angle: a, fill: red(k) ? '#E0364F' : C.ink, outline: null })
    }
    label(ctx, 'Name the trumps', t.x, t.y, 20, { angle: a, fill: C.yellow })
    label(ctx, 'They name the trumps…', w.x, w.y, 17, { angle: this.angle(1 - pl) })
  }

  status(pl) {
    const { tricks, points, size } = this.s
    return `Tricks ${tricks[pl]} – ${tricks[1 - pl]} · hands ${points[pl]} – ${points[1 - pl]} · ${size > 1 ? `${size} cards` : 'last card'}`
  }

  drawDeck(ctx, a) {
    const t = this.s.trump
    if (t >= 0) label(ctx, `${SUITS[t]} trumps`, this.w / 2 + 140, this.midY, 17, { angle: a, outline: '#FFFDF7', fill: red(t) ? '#E0364F' : C.ink })
  }
}
