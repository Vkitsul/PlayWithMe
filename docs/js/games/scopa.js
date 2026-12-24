// Scopa (rules in rules/scopa.js). Tap a card to play it. When it can take in more than one way, tap the table cards
// you want; the take happens as soon as they add up. Only the player whose turn it is sees their cards face up.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'
import * as rules from '../rules/scopa.js'

const { suitOf, valueOf } = rules
const CW = 50, CH = 72

export class Scopa extends Scene {
  /** Cousins of the game bring their own rules and their own word for clearing the table. */
  get rules() { return rules }
  get sweep() { return ['scopa', 'scope'] }
  get countdown() { return false }
  get hint() { return 'Play a card: take a table card of the same value, or cards that add up to it · clear the table for a scopa · first to 11' }

  build() {
    this.total = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.deal()
  }

  deal() {
    this.s = this.rules.round(this.first)
    this.turn = this.s.turn
    this.pick = null
    this.chosen = []
    this.show = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }
  tabletop(ctx, theme) {
    super.tabletop(ctx, theme)
    this.feltMat(ctx, this.H - 146)
  }

  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * (CW + 14), y: 90 } }
  /** Table card k of n, in screen space: up to six a row. */
  tableAt(k, n) {
    const rows = Math.ceil(n / 6), row = Math.floor(k / 6), inRow = Math.min(6, n - row * 6), col = k % 6
    return { x: this.w / 2 + (col - (inRow - 1) / 2) * (CW + 8), y: this.midY + (row - (rows - 1) / 2) * (CH + 8) }
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) return
    const l = this.lp(x, y, pl), hand = s.hands[pl]
    const k = hand.findIndex((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < CW / 2 + 4 && Math.abs(p.y - l.y) < CH / 2 })
    if (k >= 0) return this.choose(hand[k])
    if (this.pick === null) return
    const t = s.table.findIndex((_, j) => { const p = this.tableAt(j, s.table.length); return Math.abs(p.x - x) < CW / 2 + 3 && Math.abs(p.y - y) < CH / 2 + 3 })
    if (t < 0) return
    const c = s.table[t]
    this.chosen = this.chosen.includes(c) ? this.chosen.filter(q => q !== c) : [...this.chosen, c]
    sfx('tick')
    const hit = this.rules.options(s.table, this.pick).find(o => o.length === this.chosen.length && o.every(q => this.chosen.includes(q)))
    if (hit) this.put(this.pick, hit)
    else if (this.chosen.reduce((a, q) => a + valueOf(q), 0) > this.rules.need(this.pick)) {
      this.chosen = []
      buzz(20)
    }
  }

  choose(c) {
    const opts = this.rules.options(this.s.table, c)
    if (opts.length <= 1) return this.put(c, opts[0] || [])
    // More than one way to take: the player picks the table cards.
    this.pick = this.pick === c ? null : c
    this.chosen = []
    sfx('tick')
  }

  put(c, take) {
    const pl = this.s.turn, before = this.s.scope[pl], { table } = this.s, at = q => this.tableAt(table.indexOf(q), table.length)
    if (take.length) this.sweepUp([...take.map(q => ({ c: q, at: at(q) })), { c, at: { x: at(take[0]).x + 9, y: at(take[0]).y + (pl ? -14 : 14) } }], pl, 0.4)
    this.s = this.rules.play(this.s, c, take)
    this.pick = null
    this.chosen = []
    sfx(take.length ? 'pop' : 'tap')
    buzz(take.length ? 12 : 6)
    if (this.s.scope[pl] > before) {
      sfx('cheer')
      this.pop(`${this.sweep[0][0].toUpperCase()}${this.sweep[0].slice(1)}!`, { size: 46, color: C.yellow, hold: 0.6 })
    }
    if (!this.s.done) return (this.turn = this.s.turn)
    const sc = this.rules.score(this.s)
    this.total = this.total.map((t, p) => t + sc.points[p])
    this.show = sc
    this.turn = -1
    this.after(4.5, () => {
      const w = this.rules.winner(this.total)
      if (w !== null) return this.finish(w)
      this.first = 1 - this.first
      this.deal()
    })
  }

  /** Cards { c, at } stay where they lie for `wait` seconds and then go to player pl's edge of the table. */
  sweepUp(cards, pl, wait) { this.swept = cards.map(g => ({ ...g, pl, wait, t: this.time })) }

  drawSwept(ctx) {
    for (const g of this.swept ?? []) {
      const u = this.time - g.t, to = u > g.wait ? this.sp(this.W / 2, -70, g.pl) : g.at
      if (u < g.wait + 0.4) this.card(ctx, to.x, to.y, g.c, this.angle(g.pl), true)
    }
  }

  card(ctx, x, y, c, a, up, lift = false) {
    ctx.save()
    up = this.slideCard(ctx, up || c ? c : null, x, y, a, up)
    if (lift) ctx.translate(0, -12)
    box(ctx, -CW / 2, -CH / 2, CW, CH, up ? '#FFFDF7' : '#C94F4F', { stroke: lift ? '#FFC93D' : C.ink, line: lift ? 4 : 2.5, r: 7 })
    if (up) {
      label(ctx, String(valueOf(c)), 0, -16, 24, { fill: C.ink, outline: null })
      this.suit(ctx, suitOf(c), 0, 16)
    } else label(ctx, '✿', 0, 0, 22, { fill: 'rgba(255,255,255,0.7)', outline: null })
    ctx.restore()
  }

  /** Little suit marks: a gold coin, a red cup, a blue sword, a green club. */
  suit(ctx, k, x, y) {
    if (k === 0) return disc(ctx, x, y, 9, '#FFC93D', 2, false)
    if (k === 1) {
      box(ctx, x - 9, y - 9, 18, 10, '#E0364F', { stroke: C.ink, line: 2, r: 4 })
      return box(ctx, x - 2, y, 4, 9, '#E0364F', { stroke: C.ink, line: 1.5, r: 1 })
    }
    if (k === 2) return seg(ctx, x - 8, y + 9, x + 8, y - 9, '#3F7FE0', 5)
    box(ctx, x - 4, y - 11, 8, 22, '#5FA35A', { stroke: C.ink, line: 2, r: 4 })
  }

  draw(ctx) {
    const s = this.s, sh = this.show, a = this.angle(Math.max(0, s.turn))
    s.table.forEach((c, k) => {
      const p = this.tableAt(k, s.table.length)
      this.card(ctx, p.x, p.y, c, a, true, this.chosen.includes(c))
    })
    this.drawSwept(ctx)
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !sh
      hand.forEach((c, k) => {
        const p = this.handAt(k, hand.length), q = this.sp(p.x, p.y, pl)
        this.card(ctx, q.x, q.y, c, ang, mine, mine && this.pick === c)
      })
      const t = this.sp(this.W / 2, 22, pl), info = this.sp(this.W / 2, 160, pl)
      label(ctx, `You ${this.total[pl]} · them ${this.total[1 - pl]} · first to ${this.rules.GOAL}`, t.x, t.y, 15, { angle: ang })
      label(ctx, `${s.taken[pl].length} cards taken${s.scope[pl] ? ` · ${s.scope[pl]} ${this.sweep[s.scope[pl] > 1 ? 1 : 0]}` : ''} · ${s.deck.length} in the deck`, info.x, info.y, 13, { angle: ang, alpha: 0.85 })
      if (sh) {
        const r = this.sp(this.W / 2, 210, pl)
        label(ctx, `+${sh.points[pl]}: ${sh.why[pl].join(', ') || 'nothing this time'}`, r.x, r.y, 17, { angle: ang, fill: C.yellow })
      } else if (mine && this.pick !== null) {
        const r = this.sp(this.W / 2, 210, pl)
        label(ctx, `Tap table cards adding up to ${this.rules.need(this.pick)}`, r.x, r.y, 16, { angle: ang, fill: C.yellow })
      }
    }
    const turn = this.over || sh ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
  }
}
