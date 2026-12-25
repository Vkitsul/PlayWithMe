// Klondike, the classic patience: build the four suits up from the ace, and the columns down in alternating colors.
// Tap a card and it goes where it fits best; tap the deck to turn one. Three times through the deck.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, court, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'
import { suit } from './golf.js'

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], RED = '#E8303F', PASSES = 3
const red = c => c.suit < 2

/** Can `card` go on the column whose bottom card is `under` (or an empty column)? */
export const fitsColumn = (card, under) => (under ? under.up && red(under) !== red(card) && under.rank === card.rank + 1 : card.rank === 12)
/** Can `card` go on a foundation pile? */
export const fitsHome = (card, pile) => (pile.length ? pile[pile.length - 1].suit === card.suit && pile[pile.length - 1].rank === card.rank - 1 : card.rank === 0)

export function deal(random = Math.random) {
  const deck = shuffle([...Array(52).keys()].map(i => ({ rank: i % 13, suit: Math.floor(i / 13), up: false })), random)
  const cols = Array.from({ length: 7 }, (_, c) => deck.splice(0, c + 1))
  for (const col of cols) col[col.length - 1].up = true
  return { cols, stock: deck, waste: [], homes: [[], [], [], []], passes: 1 }
}

/** The best place for the cards from `col` index `i` (or the waste when col is -1): a foundation first, then a column. */
export function target(s, from, i) {
  const src = from < 0 ? s.waste : s.cols[from], card = src[i], run = src.length - i
  if (!card?.up) return null
  if (run === 1) {
    const h = s.homes.findIndex(p => fitsHome(card, p))
    if (h >= 0) return { home: h }
  }
  // Prefer a column with cards on it; a king only moves to an empty column when it would free something.
  const order = [...s.cols.keys()].filter(c => c !== from).sort((a, b) => (s.cols[a].length ? 0 : 1) - (s.cols[b].length ? 0 : 1))
  for (const c of order) {
    const col = s.cols[c]
    if (!fitsColumn(card, col[col.length - 1])) continue
    if (!col.length && from >= 0 && i === 0) continue
    return { col: c }
  }
  return null
}

export function anyMove(s) {
  if (s.stock.length || (s.waste.length && s.passes < PASSES)) return true
  if (s.waste.length && target(s, -1, s.waste.length - 1)) return true
  return s.cols.some((col, c) => col.some((card, i) => card.up && target(s, c, i)))
}

export class Klondike extends Solo {
  get hint() { return 'Tap a card to move it · tap the deck to turn one · three times through' }

  build() {
    const a = this.area
    this.cw = Math.floor((a.w - 6 * 5) / 7)
    this.ch = Math.round(this.cw * 1.4)
    this.tx = Math.round(this.w / 2 - (7 * this.cw + 6 * 5) / 2)
    this.topY = a.y + 8
    this.colY = this.topY + this.ch + 22
    this.room = a.y + a.h - this.colY - 8
    this.s = deal()
    this.score = 0
    this.flying = []
    this.done = false
  }

  colX(c) { return this.tx + c * (this.cw + 5) }
  homeX(h) { return this.colX(3 + h) }

  /** Card spacing in a column, tighter when it gets long. */
  gaps(col) {
    const down = col.filter(c => !c.up).length, up = col.length - down
    let dn = 9, upGap = Math.round(this.ch * 0.32)
    const need = down * dn + Math.max(0, up - 1) * upGap + this.ch
    if (need > this.room) upGap = Math.max(12, (this.room - this.ch - down * dn) / Math.max(1, up - 1))
    return { dn, upGap }
  }

  cardY(col, i) {
    const { dn, upGap } = this.gaps(col)
    let y = this.colY
    for (let k = 0; k < i; k++) y += col[k].up ? upGap : dn
    return y
  }

  touchDown(id, x, y) {
    if (this.done) return
    const s = this.s
    if (y >= this.topY && y <= this.topY + this.ch) {
      if (x >= this.colX(0) && x <= this.colX(0) + this.cw) return this.turn()
      if (x >= this.colX(1) && x <= this.colX(1) + this.cw && s.waste.length) return this.tryMove(-1, s.waste.length - 1)
      return
    }
    for (let c = 0; c < 7; c++) {
      const col = s.cols[c]
      if (x < this.colX(c) || x > this.colX(c) + this.cw) continue
      for (let i = col.length - 1; i >= 0; i--) {
        const top = this.cardY(col, i)
        if (y >= top && y <= (i === col.length - 1 ? top + this.ch : this.cardY(col, i + 1))) return this.tryMove(c, i)
      }
    }
  }

  turn() {
    const s = this.s
    if (s.stock.length) {
      const card = s.stock.pop()
      card.up = true
      s.waste.push(card)
      this.fly([card], this.colX(0), this.topY)
      sfx('tap')
    } else if (s.waste.length && s.passes < PASSES) {
      s.stock = s.waste.reverse().map(c => ({ ...c, up: false }))
      s.waste = []
      s.passes++
      sfx('splat')
      this.say(`Pass ${s.passes} of ${PASSES}`, this.w / 2, this.colY - 6, { size: 26, hold: 0.3 })
    } else {
      // Out of passes: tapping the empty deck ends the game with the score so far.
      this.done = true
      this.say('Well played', this.w / 2, this.h / 2, { size: 32, hold: 0.6 })
      return this.after(1.2, () => this.finish(this.score))
    }
    this.check()
  }

  tryMove(from, i) {
    const s = this.s, src = from < 0 ? s.waste : s.cols[from], to = target(s, from, i)
    if (!to) {
      this.wrong = { from, i, t: this.time }
      return buzz(6)
    }
    const x0 = from < 0 ? this.colX(1) : this.colX(from), y0 = from < 0 ? this.topY : this.cardY(src, i)
    const cards = src.splice(i)
    if (to.home !== undefined) {
      s.homes[to.home].push(...cards)
      this.score += 10
      sfx('pop')
    } else {
      s.cols[to.col].push(...cards)
      if (from < 0) this.score += 5
      sfx('tick')
    }
    this.fly(cards, x0, y0)
    if (from >= 0 && src.length && !src[src.length - 1].up) {
      src[src.length - 1].up = true
      this.score += 5
    }
    this.bumpHud()
    buzz(8)
    this.check()
  }

  fly(cards, x, y) {
    for (const [k, card] of cards.entries()) this.flying.push({ card, x, y: y + k * 20, t: this.time })
  }

  check() {
    const s = this.s
    if (s.homes.every(p => p.length === 13)) {
      this.done = true
      const bonus = 100 + Math.max(0, 300 - Math.round(this.elapsed))
      this.score += bonus
      this.confetti(this.w / 2, this.topY + this.ch, [C.yellow, C.white, RED, C.blue], 50)
      this.say(`All home! +${bonus}`, this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.8 })
      sfx('cheer')
      return this.after(1.6, () => this.finish(this.score))
    }
    // With the deck turned and every card face up, the rest is automatic.
    if (!s.stock.length && !s.waste.length && s.cols.every(col => col.every(c => c.up))) {
      this.after(0.12, () => {
        if (this.done) return
        for (let c = 0; c < 7; c++) if (s.cols[c].length && target(s, c, s.cols[c].length - 1)?.home !== undefined) return this.tryMove(c, s.cols[c].length - 1)
      })
      return
    }
    if (!anyMove(s)) {
      this.done = true
      this.say('No more moves', this.w / 2, this.h / 2, { size: 32, hold: 0.6 })
      this.after(1.4, () => this.finish(this.score))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'picnic', 'tables')
    box(ctx, this.field.x + 2, this.topY - 8, this.field.w - 4, this.field.y + this.field.h - this.topY + 4, 'rgba(30,110,70,0.55)', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 18 })
    for (let k = 0; k < 7; k++) if (k !== 2) box(ctx, this.colX(k), this.topY, this.cw, this.ch, 'rgba(255,255,255,0.12)', { stroke: 'rgba(255,255,255,0.45)', line: 2, r: 7 })
    for (let h = 0; h < 4; h++) suit(ctx, h, this.homeX(h) + this.cw / 2, this.topY + this.ch / 2, this.cw * 0.45, 'rgba(255,255,255,0.35)')
    for (let c = 0; c < 7; c++) box(ctx, this.colX(c), this.colY, this.cw, this.ch, null, { stroke: 'rgba(255,255,255,0.3)', line: 2, r: 7 })
  }

  card(ctx, card, x, y, { glow = false } = {}) {
    const { cw, ch } = this
    box(ctx, x + 1, y + 3, cw, ch, 'rgba(36,33,59,0.35)', { r: 7 })
    if (!card.up) {
      box(ctx, x, y, cw, ch, '#5B4FA8', { stroke: C.ink, line: 2.5, r: 7 })
      box(ctx, x + 4, y + 4, cw - 8, ch - 8, null, { stroke: 'rgba(255,255,255,0.45)', line: 2, r: 5 })
      return
    }
    box(ctx, x, y, cw, ch, '#FFFDF7', { stroke: glow ? C.yellow : C.ink, line: glow ? 4 : 2.5, r: 7 })
    const color = red(card) ? RED : C.ink
    label(ctx, RANKS[card.rank], x + 4, y + 11, card.rank === 9 ? 12 : 14, { fill: color, outline: null, align: 'left' })
    suit(ctx, card.suit, x + this.cw - 10, y + 11, 11, color)
    if (!'JQK'.includes(RANKS[card.rank])) return suit(ctx, card.suit, x + cw / 2, y + ch * 0.62, cw * 0.5, color)
    ctx.save()
    ctx.translate(x + cw / 2, y + ch * 0.64)
    ctx.scale(cw / 50, cw / 50)
    court(ctx, RANKS[card.rank], color === RED ? '#FF8A95' : '#8C9BE8')
    ctx.restore()
  }

  draw(ctx) {
    const s = this.s, t = this.time, flying = new Set(this.flying.filter(f => t - f.t < 0.18).map(f => f.card))
    this.flying = this.flying.filter(f => t - f.t < 0.18)
    const spot = card => {
      for (let c = 0; c < 7; c++) {
        const i = s.cols[c].indexOf(card)
        if (i >= 0) return { x: this.colX(c), y: this.cardY(s.cols[c], i) }
      }
      const h = s.homes.findIndex(p => p.includes(card))
      if (h >= 0) return { x: this.homeX(h), y: this.topY }
      return { x: this.colX(1), y: this.topY }
    }
    // The deck, the turned card and the four suit piles.
    if (s.stock.length) for (let k = Math.min(3, s.stock.length) - 1; k >= 0; k--) this.card(ctx, s.stock[0], this.colX(0) - k * 2, this.topY - k * 2)
    else {
      const again = s.waste.length && s.passes < PASSES
      label(ctx, again ? '↻' : 'End', this.colX(0) + this.cw / 2, this.topY + this.ch / 2, again ? 26 : 16, { alpha: 0.8 })
    }
    const w = s.waste.filter(c => !flying.has(c))
    if (w.length > 1) this.card(ctx, w[w.length - 2], this.colX(1), this.topY)
    if (w.length) this.card(ctx, w[w.length - 1], this.colX(1), this.topY, { glow: !!target(s, -1, s.waste.length - 1) && w[w.length - 1] === s.waste[s.waste.length - 1] })
    s.homes.forEach((p, h) => {
      const shown = p.filter(c => !flying.has(c))
      if (shown.length) this.card(ctx, shown[shown.length - 1], this.homeX(h), this.topY)
    })
    s.cols.forEach((col, c) => col.forEach((card, i) => {
      if (flying.has(card)) return
      const shake = this.wrong?.from === c && this.wrong.i <= i && t - this.wrong.t < 0.25 ? Math.sin(t * 60) * 3 : 0
      this.card(ctx, card, this.colX(c) + shake, this.cardY(col, i))
    }))
    for (const f of this.flying) {
      const k = Math.min(1, (t - f.t) / 0.18), to = spot(f.card)
      this.card(ctx, f.card, f.x + (to.x - f.x) * k, f.y + (to.y - f.y) * k - Math.sin(k * Math.PI) * 24)
    }
    label(ctx, `${s.stock.length}`, this.colX(0) + this.cw / 2, this.topY + this.ch + 10, 12)
    blob(ctx, this.colX(2) + this.cw / 2, this.topY + this.ch * 0.6, 16, C.blue, { mood: this.done && !s.homes.every(p => p.length === 13) ? 'sad' : 'happy', blink: t % 3.6 > 3.48, look: { x: this.colX(1), y: this.topY } })
    this.drawHud(ctx, this.score, { extra: ['PASS', `${s.passes}/${PASSES}`] })
  }
}
