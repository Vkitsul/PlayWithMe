// Scopa (rules in rules/scopa.js). Tap a card to play it. When it can take in more than one way, tap the table cards
// you want; the take happens as soon as they add up. Only the player whose turn it is sees their cards face up.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, court, disc, label, seg } from '../draw.js'
import * as rules from '../rules/scopa.js'

const { suitOf, valueOf } = rules
const CW = 50, CH = 72
/** Where the marks of a one to a seven lie, and the color of each suit's court. */
const MARKS = [[], [[0, 7]], [[0, -6], [0, 19]], [[0, -11], [0, 7], [0, 25]], [[-11, -4], [11, -4], [-11, 19], [11, 19]], [[-12, -5], [12, -5], [0, 8], [-12, 21], [12, 21]], [[-11, -8], [11, -8], [-11, 8], [11, 8], [-11, 24], [11, 24]], [[-13, -7], [13, -7], [0, 0], [-13, 9], [13, 9], [-13, 25], [13, 25]]]
const COATS = ['#FFD75E', '#FF7A85', '#7FB2FF', '#8FD077']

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
      // The number in the corner, then as many marks as it says; from eight on a page, a horse and a king.
      const v = valueOf(c), k = suitOf(c), at = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); this.suit(ctx, k, 0, 0); ctx.restore() }
      label(ctx, String(v), v > 9 ? -13 : -16, -24, 19, { fill: C.ink, outline: null })
      if (v > 7) {
        at(15, -24, 0.75)
        ctx.translate(0, 10)
        court(ctx, 'JNK'[v - 8], COATS[k])
      } else for (const [x, y] of MARKS[v]) at(x, y, (v === 1 ? 1.7 : v < 4 ? 0.95 : 0.8) * (k === 1 ? 0.8 : 1))
    } else this.back(ctx, CW, CH, '✿')
    ctx.restore()
  }

  /** The back: a framed panel with a flower and a dotted border. */
  back(ctx, w, h, mark) {
    box(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 'rgba(255,255,255,0.12)', { stroke: 'rgba(255,255,255,0.65)', line: 1.8, r: 5 })
    for (const y of [-1, 1]) for (const x of [-1, 1]) disc(ctx, x * (w / 2 - 11), y * (h / 2 - 11), 2, 'rgba(255,255,255,0.65)', 0, false)
    label(ctx, mark, 0, 0, 22, { fill: 'rgba(255,255,255,0.85)', outline: null })
  }

  /** Little suit marks: a gold coin, a red cup, a blue sword, a green club. */
  suit(ctx, k, x, y) {
    if (k === 0) {
      disc(ctx, x, y, 9, '#FFC93D', 2, false)
      return disc(ctx, x, y, 4.5, '#FFE9A0', 1.5, false)
    }
    if (k === 1) {
      box(ctx, x - 6, y + 6, 12, 4, '#E0364F', { stroke: C.ink, line: 1.5, r: 2 })
      box(ctx, x - 2, y, 4, 7, '#E0364F', { stroke: C.ink, line: 1.5, r: 1 })
      box(ctx, x - 9, y - 9, 18, 11, '#E0364F', { stroke: C.ink, line: 2, r: 4 })
      return box(ctx, x - 6, y - 6.5, 3, 5, 'rgba(255,255,255,0.6)', { r: 1.5 })
    }
    if (k === 2) {
      for (const [w, col] of [[7, C.ink], [3.5, '#7FB2FF']]) seg(ctx, x - 3, y + 4, x + 7, y - 9, col, w)
      for (const [w, col] of [[6, C.ink], [3, C.yellow]]) { seg(ctx, x - 8, y + 1, x + 1, y + 8, col, w); seg(ctx, x - 4, y + 5, x - 7, y + 9, col, w) }
      return
    }
    ctx.beginPath()
    ctx.moveTo(x - 2.5, y + 11)
    ctx.quadraticCurveTo(x - 8, y - 6, x - 4, y - 10)
    ctx.quadraticCurveTo(x, y - 13, x + 4, y - 10)
    ctx.quadraticCurveTo(x + 8, y - 6, x + 2.5, y + 11)
    ctx.closePath()
    ctx.fillStyle = '#6DB563'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, x - 1.5, y - 6, x - 1, y + 1, '#B9E6A0', 2)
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
