// Golf Solitaire, the traditional patience: tap a card at the foot of a column if it is one higher or one lower
// than the card on the pile (aces and kings do not wrap). Stuck? Tap the deck for a new pile card.
// Every card cleared scores, long runs score more, and clearing all seven columns pays for the deck left over.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, court, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RED = '#E8303F'

/** The four suits as little cartoon shapes, centered on (x, y), `s` tall. */
export function suit(ctx, kind, x, y, s, fill) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s / 20, s / 20)
  ctx.beginPath()
  if (kind === 0) {
    ctx.moveTo(0, 9)
    ctx.bezierCurveTo(-14, -1, -9, -13, 0, -5)
    ctx.bezierCurveTo(9, -13, 14, -1, 0, 9)
  } else if (kind === 1) {
    ctx.moveTo(0, -10)
    ctx.lineTo(8, 0)
    ctx.lineTo(0, 10)
    ctx.lineTo(-8, 0)
    ctx.closePath()
  } else if (kind === 2) {
    ctx.moveTo(0, -10)
    ctx.bezierCurveTo(14, 0, 9, 11, 0, 4)
    ctx.bezierCurveTo(-9, 11, -14, 0, 0, -10)
    ctx.moveTo(0, 2)
    ctx.lineTo(4, 10)
    ctx.lineTo(-4, 10)
    ctx.closePath()
  } else {
    for (const [cx, cy] of [[0, -5], [-5.5, 2], [5.5, 2]]) {
      ctx.moveTo(cx + 5, cy)
      ctx.arc(cx, cy, 5, 0, Math.PI * 2)
    }
    ctx.moveTo(0, 2)
    ctx.lineTo(4, 10)
    ctx.lineTo(-4, 10)
    ctx.closePath()
  }
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

export class GolfSolitaire extends Solo {
  get hint() { return 'Tap a card one higher or one lower than the pile · tap the deck when stuck' }

  build() {
    const a = this.area
    this.cw = Math.floor((a.w - 6 * 5) / 7)
    this.ch = Math.round(this.cw * 1.4)
    this.step = Math.min(30, Math.floor((a.h * 0.55 - this.ch) / 4))
    this.tx = Math.round(this.w / 2 - (7 * this.cw + 6 * 5) / 2)
    this.ty = a.y + 16
    this.py = Math.min(a.y + a.h - this.ch - 30, this.ty + 4 * this.step + this.ch + 56)
    const deck = shuffle([...Array(52).keys()].map(i => ({ rank: i % 13, suit: Math.floor(i / 13) })))
    this.cols = Array.from({ length: 7 }, () => deck.splice(0, 5))
    this.pile = [deck.pop()]
    this.stock = deck
    this.score = 0
    this.run = 0
    this.moving = null
  }

  colX(c) { return this.tx + c * (this.cw + 5) }
  stockSpot() { return { x: this.w / 2 - this.cw - 20, y: this.py } }
  pileSpot() { return { x: this.w / 2 + 20, y: this.py } }

  playable(card) {
    const top = this.pile[this.pile.length - 1]
    return Math.abs(card.rank - top.rank) === 1
  }

  anyMove() { return this.cols.some(col => col.length && this.playable(col[col.length - 1])) }

  touchDown(id, x, y) {
    if (this.moving) return
    for (let c = 0; c < 7; c++) {
      const col = this.cols[c]
      if (!col.length) continue
      const cx = this.colX(c), cy = this.ty + (col.length - 1) * this.step
      if (x < cx || x > cx + this.cw || y < this.ty || y > cy + this.ch) continue
      const card = col[col.length - 1]
      if (!this.playable(card)) {
        this.wrong = { c, t: this.time }
        return buzz(6)
      }
      col.pop()
      this.fly(card, { x: cx, y: cy })
      this.run++
      this.score += 10 + Math.max(0, this.run - 2) * 5
      this.bumpHud()
      sfx(this.run >= 5 ? 'cheer' : 'pop')
      buzz(10)
      if (this.run >= 5 && this.run % 5 === 0) this.say(`Run of ${this.run}!`, this.w / 2, this.py - 50, { size: 32, color: C.yellow, hold: 0.3 })
      this.afterMove()
      return
    }
    const s = this.stockSpot()
    if (this.stock.length && x > s.x - 10 && x < s.x + this.cw + 10 && y > s.y - 10 && y < s.y + this.ch + 10) {
      this.fly(this.stock.pop(), s)
      this.run = 0
      sfx('tap')
      this.afterMove()
    }
  }

  fly(card, from) {
    this.pile.push(card)
    this.moving = { card, from, t: this.time }
    this.after(0.16, () => (this.moving = null))
  }

  afterMove() {
    if (this.cols.every(c => !c.length)) {
      const bonus = 50 + this.stock.length * 10
      this.score += bonus
      const p = this.pileSpot()
      this.say(`All clear! +${bonus}`, this.w / 2, this.h / 2, { size: 34, color: C.yellow, hold: 0.6 })
      this.confetti(p.x, p.y, [C.yellow, C.white, RED, C.blue], 40)
      this.after(1.2, () => this.finish(this.score))
    } else if (!this.stock.length && !this.anyMove()) {
      this.say('No more moves', this.w / 2, this.h / 2, { size: 32, hold: 0.6 })
      this.after(1.2, () => this.finish(this.score))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'cafe', 'tables')
    box(ctx, this.field.x + 2, this.ty - 10, this.field.w - 4, (4 * this.step) + this.ch + 20, 'rgba(30,90,60,0.55)', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 16 })
    box(ctx, this.field.x + 30, this.py - 14, this.field.w - 60, this.ch + 28, 'rgba(30,90,60,0.55)', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 16 })
  }

  card(ctx, card, x, y, { back = false, glow = false, dim = false } = {}) {
    const { cw, ch } = this
    box(ctx, x + 1, y + 3, cw, ch, 'rgba(36,33,59,0.35)', { r: 7 })
    if (back) {
      box(ctx, x, y, cw, ch, '#5B4FA8', { stroke: C.ink, line: 2.5, r: 7 })
      box(ctx, x + 5, y + 5, cw - 10, ch - 10, null, { stroke: 'rgba(255,255,255,0.5)', line: 2, r: 5 })
      suit(ctx, 0, x + cw / 2, y + ch / 2, cw * 0.4, 'rgba(255,255,255,0.45)')
      return
    }
    box(ctx, x, y, cw, ch, dim ? '#E5E0D5' : '#FFFDF7', { stroke: glow ? C.yellow : C.ink, line: glow ? 4 : 2.5, r: 7 })
    const color = card.suit < 2 ? RED : C.ink
    label(ctx, RANKS[card.rank], x + 5, y + 12, card.rank === 9 ? 13 : 15, { fill: color, outline: null, align: 'left' })
    suit(ctx, card.suit, x + cw - 11, y + 12, 12, color)
    if (!'JQK'.includes(RANKS[card.rank])) return suit(ctx, card.suit, x + cw / 2, y + ch * 0.62, cw * 0.55, color)
    ctx.save()
    ctx.translate(x + cw / 2, y + ch * 0.64)
    ctx.scale(cw / 50, cw / 50)
    court(ctx, RANKS[card.rank], color === RED ? '#FF8A95' : '#8C9BE8')
    ctx.restore()
  }

  draw(ctx) {
    const hint = !this.moving && this.anyMove()
    for (let c = 0; c < 7; c++) {
      const col = this.cols[c], shake = this.wrong?.c === c && this.time - this.wrong.t < 0.25 ? Math.sin(this.time * 60) * 3 : 0
      col.forEach((card, i) => {
        const last = i === col.length - 1
        this.card(ctx, card, this.colX(c) + (last ? shake : 0), this.ty + i * this.step, { glow: last && hint && this.playable(card), dim: !last })
      })
    }
    const s = this.stockSpot()
    if (this.stock.length) {
      for (let k = Math.min(3, this.stock.length) - 1; k >= 0; k--) this.card(ctx, null, s.x - k * 2, s.y - k * 2, { back: true })
      label(ctx, String(this.stock.length), s.x + this.cw / 2, s.y + this.ch + 14, 14)
    } else box(ctx, s.x, s.y, this.cw, this.ch, null, { stroke: 'rgba(255,255,255,0.5)', line: 2, r: 7 })
    const p = this.pileSpot(), m = this.moving
    const under = m ? this.pile[this.pile.length - 2] : null
    if (under) this.card(ctx, under, p.x, p.y)
    const top = this.pile[this.pile.length - 1]
    if (m) {
      const k = Math.min(1, (this.time - m.t) / 0.16)
      this.card(ctx, top, m.from.x + (p.x - m.from.x) * k, m.from.y + (p.y - m.from.y) * k - Math.sin(k * Math.PI) * 30)
    } else this.card(ctx, top, p.x, p.y)
    // The blob keeps an eye on the pile.
    blob(ctx, p.x + this.cw + 40, p.y + this.ch - 18, 18, C.blue, { look: p, mood: this.over && !this.cols.every(c => !c.length) ? 'sad' : 'happy', blink: this.time % 3.6 > 3.48 })
    this.drawHud(ctx, this.score, { extra: ['RUN', String(this.run)] })
  }
}
