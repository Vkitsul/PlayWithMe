// Card Golf (rules in rules/cardgolf.js). Cards are drawn as in Scopa (games/scopa.js). Nobody knows the cards that lie face
// down, so there is nothing to hide from each other.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/cardgolf.js'

export class CardGolf extends Scopa {
  get hint() { return 'Swap cards for lower ones · two alike in a column count nothing, tens neither · lowest after three deals wins' }

  deal() {
    this.s = rules.deal(this.first)
    this.n = (this.n ?? 0) + 1
    this.turn = this.s.turn
    this.show = null
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  /** Card i of a hand: the upper row lies nearer the middle. */
  cell(i) { return { x: this.W / 2 + ((i % 3) - 1) * 66, y: i < 3 ? 168 : 86 } }
  spot(k) { return { x: this.w / 2 + (k === 'deck' ? -40 : 40), y: this.midY } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) {
      // The two piles lie on the middle line: a tap there counts for whoever is to move.
      if (!this.live || this.over || this.show || Math.abs(y - this.midY) > 44) return
    }
    const on = k => Math.abs(this.spot(k).x - x) < 32 && Math.abs(this.midY - y) < 42
    if (!s.held && !s.flip) {
      const from = on('deck') ? 'deck' : on('pile') ? 'pile' : null
      return from ? this.act(rules.take(s, from), 'tap') : undefined
    }
    if (s.held?.from === 'deck' && on('pile')) return this.act(rules.toss(s), 'tap')
    const l = this.lp(x, y, s.turn), i = s.grid[s.turn].findIndex((_, k) => { const q = this.cell(k); return Math.abs(q.x - l.x) < 31 && Math.abs(q.y - l.y) < 40 })
    if (i < 0) return
    if (s.held) return this.act(rules.swap(s, i), 'pop')
    if (!s.grid[s.turn][i].up) this.act(rules.turnUp(s, i), 'pop')
  }

  act(to, sound) {
    const was = this.s
    this.s = to
    sfx(sound)
    buzz(6)
    this.turn = to.turn
    if (to.closed !== null && was.closed === null && !to.done) this.pop('Last turn!', { players: [to.turn], size: 32, color: C.yellow, hold: 0.3 })
    if (!to.done) return
    this.show = to.grid.map(rules.score)
    this.total = this.total.map((t, p) => t + this.show[p])
    this.turn = -1
    sfx('cheer')
    this.after(4, () => {
      const [a, b] = this.total
      if (this.n >= rules.DEALS) return this.finish(a === b ? null : a < b ? 0 : 1)
      this.first = 1 - this.first
      this.deal()
    })
  }

  draw(ctx) {
    const s = this.s, sh = this.show, d = this.spot('deck'), p = this.spot('pile'), face = this.angle(sh ? 0 : s.turn)
    for (const k of [6, 3, 0]) if (s.deck.length > k) this.card(ctx, d.x - k, d.y - k, 0, 0, false)
    if (s.pile.length) this.card(ctx, p.x, p.y, s.pile[0], face, true)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), mine = pl === s.turn && !sh && !this.over
      s.grid[pl].forEach((g, i) => { const q = this.cell(i), c = this.sp(q.x, q.y, pl); this.card(ctx, c.x, c.y, g.c, a, g.up) })
      if (mine && s.held) { const h = this.sp(this.W - 44, 127, pl); this.card(ctx, h.x, h.y, s.held.c, a, true, true) }
      const t = this.sp(this.W / 2, 24, pl), m = this.sp(this.W / 2, 238, pl)
      label(ctx, `Deal ${this.n} of ${rules.DEALS} · you ${this.total[pl]} · them ${this.total[1 - pl]} · low wins`, t.x, t.y, 15, { angle: a })
      const text = sh ? `This deal: ${sh[pl]}` : !mine ? '' : s.flip ? 'Now turn one of yours up' : !s.held ? 'Take from the deck or the pile' : s.held.from === 'deck' ? 'Swap it, or drop it on the pile' : 'Swap it with one of yours'
      if (text) label(ctx, text, m.x, m.y, 18, { angle: a, fill: sh ? C.yellow : C.white })
    }
    this.drawTurnBar(ctx, this.over || sh ? -1 : s.turn)
  }
}
