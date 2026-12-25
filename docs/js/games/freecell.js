// FreeCell, the open patience: every card is dealt face up into eight columns. Build the four suits up from the ace,
// columns down in alternating colors, with four free cells to park single cards. Tap a card and it goes where it
// fits best. Almost every deal can be won: play for time.

import { buzz, sfx } from '../engine.js'
import { C, box, court, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'
import { suit } from './golf.js'

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], RED = '#E8303F', FLY = 0.16
const red = c => c.suit < 2

export function deal(random = Math.random) {
  const deck = shuffle([...Array(52).keys()].map(i => ({ rank: i % 13, suit: Math.floor(i / 13) })), random)
  const cols = Array.from({ length: 8 }, () => [])
  deck.forEach((card, i) => cols[i % 8].push(card))
  return { cols, cells: [null, null, null, null], homes: [[], [], [], []] }
}

const fitsOn = (card, under) => !under || (red(under) !== red(card) && under.rank === card.rank + 1)
const fitsHome = (card, pile) => (pile.length ? pile[pile.length - 1].suit === card.suit && pile[pile.length - 1].rank === card.rank - 1 : card.rank === 0)
/** Whether the cards from index i down form one run: each one lower and the other color. */
const isRun = (col, i) => col.slice(i).every((c, k, run) => !k || fitsOn(c, run[k - 1]))

/** How many cards may move at once, parking the others in free cells and empty columns on the way. */
export function capacity(s, toEmpty) {
  const free = s.cells.filter(c => !c).length, empty = s.cols.filter(c => !c.length).length - (toEmpty ? 1 : 0)
  return (free + 1) * 2 ** Math.max(0, empty)
}

/** Where the cards from column `from` index i (or free cell `cell`) should go: a suit pile, a column or a cell. */
export function target(s, { col: from, i, cell }) {
  const card = cell !== undefined ? s.cells[cell] : s.cols[from][i]
  if (!card) return null
  const run = cell !== undefined ? 1 : s.cols[from].length - i
  if (cell === undefined && !isRun(s.cols[from], i)) return null
  if (run === 1) {
    // Each suit has its own pile, under its own symbol.
    if (fitsHome(card, s.homes[card.suit])) return { home: card.suit }
  }
  const cols = [...s.cols.keys()].filter(c => c !== from)
  for (const c of cols) if (s.cols[c].length && fitsOn(card, s.cols[c][s.cols[c].length - 1]) && run <= capacity(s, false)) return { col: c }
  // An empty column takes a run, unless that just moves a whole column across.
  if (!(from !== undefined && i === 0)) for (const c of cols) if (!s.cols[c].length && run <= capacity(s, true)) return { col: c }
  if (run === 1 && cell === undefined) {
    const f = s.cells.findIndex(c => !c)
    if (f >= 0) return { cell: f }
  }
  return null
}

/** Moves cards as `target` said; returns the cards moved. */
export function move(s, src, to) {
  const cards = src.cell !== undefined ? [s.cells[src.cell]] : s.cols[src.col].splice(src.i)
  if (src.cell !== undefined) s.cells[src.cell] = null
  if (to.home !== undefined) s.homes[to.home].push(...cards)
  else if (to.col !== undefined) s.cols[to.col].push(...cards)
  else s.cells[to.cell] = cards[0]
  return cards
}

/** A card that can go home with nothing left that might still need it: twos always, others once both piles of the
 * other color hold the card one lower. */
export function safeHome(s) {
  const lowest = color => Math.min(...[0, 1, 2, 3].filter(k => (k < 2) === color).map(k => s.homes[k].length))
  const ok = card => fitsHome(card, s.homes[card.suit]) && card.rank <= Math.max(1, lowest(!red(card)))
  for (let f = 0; f < 4; f++) if (s.cells[f] && ok(s.cells[f])) return { cell: f }
  for (let c = 0; c < 8; c++) if (s.cols[c].length && ok(s.cols[c][s.cols[c].length - 1])) return { col: c, i: s.cols[c].length - 1 }
  return null
}

export const won = s => s.homes.every(p => p.length === 13)

export class FreeCell extends Solo {
  get hint() { return 'Tap a card to move it · four free cells for single cards' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.gap = 4
    this.cw = Math.floor((a.w - 7 * this.gap) / 8)
    this.ch = Math.round(this.cw * 1.4)
    this.tx = Math.round(this.w / 2 - (8 * this.cw + 7 * this.gap) / 2)
    this.topY = a.y + 6
    this.colY = this.topY + this.ch + 18
    this.undoBtn = { x: this.w / 2 - 60, y: a.y + a.h - 50, w: 120, h: 42 }
    this.room = this.undoBtn.y - 10 - this.colY
    this.s = deal()
    this.history = []
    this.flying = []
    this.done = false
  }

  x(c) { return this.tx + c * (this.cw + this.gap) }

  step(col) { return Math.min(Math.round(this.ch * 0.34), col.length > 1 ? (this.room - this.ch) / (col.length - 1) : 0) }

  cardY(col, i) { return this.colY + i * this.step(col) }

  touchDown(id, x, y) {
    if (this.done) return
    const b = this.undoBtn
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return this.undo()
    const c = Math.floor((x - this.tx) / (this.cw + this.gap))
    if (c < 0 || c > 7) return
    if (y >= this.topY && y <= this.topY + this.ch) {
      if (c < 4 && this.s.cells[c]) this.tryMove({ cell: c })
      return
    }
    const col = this.s.cols[c]
    for (let i = col.length - 1; i >= 0; i--) {
      const top = this.cardY(col, i)
      if (y >= top && y <= (i === col.length - 1 ? top + this.ch : this.cardY(col, i + 1))) return this.tryMove({ col: c, i })
    }
  }

  where(src) {
    if (src.cell !== undefined) return { x: this.x(src.cell), y: this.topY }
    return { x: this.x(src.col), y: this.cardY(this.s.cols[src.col], src.i) }
  }

  tryMove(src, auto = false) {
    const s = this.s, to = target(s, src)
    if (!to) {
      this.wrong = { ...src, t: this.time }
      return buzz(6)
    }
    if (!auto) this.history.push(JSON.stringify(s))
    const from = this.where(src), cards = move(s, src, to)
    for (const [k, card] of cards.entries()) this.flying.push({ card, x: from.x, y: from.y + k * 18, t: this.time })
    if (!auto) buzz(8)
    sfx(to.home !== undefined ? 'pop' : 'tick')
    this.after(FLY, () => this.settle())
  }

  undo() {
    if (!this.history.length) return buzz(4)
    this.s = JSON.parse(this.history.pop())
    this.flying = []
    sfx('tick')
  }

  settle() {
    if (this.done) return
    const s = this.s
    if (won(s)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.topY + this.ch, [C.yellow, C.white, RED, C.blue], 50)
      this.say('All home!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      return this.after(1.6, () => this.finish(Math.round(this.elapsed)))
    }
    const next = safeHome(s)
    if (next && !this.flying.some(f => this.time - f.t < FLY)) this.tryMove(next, true)
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'picnic', 'tables')
    const f = this.field
    box(ctx, f.x + 2, this.topY - 6, f.w - 4, this.undoBtn.y - this.topY, 'rgba(30,110,70,0.55)', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 18 })
    for (let k = 0; k < 8; k++) {
      box(ctx, this.x(k), this.topY, this.cw, this.ch, k < 4 ? 'rgba(255,255,255,0.12)' : null, { stroke: 'rgba(255,255,255,0.45)', line: 2, r: 6 })
      if (k >= 4) suit(ctx, k - 4, this.x(k) + this.cw / 2, this.topY + this.ch / 2, this.cw * 0.45, 'rgba(255,255,255,0.35)')
      box(ctx, this.x(k), this.colY, this.cw, this.ch, null, { stroke: 'rgba(255,255,255,0.3)', line: 2, r: 6 })
    }
  }

  card(ctx, card, x, y) {
    const { cw, ch } = this, color = red(card) ? RED : C.ink
    box(ctx, x + 1, y + 3, cw, ch, 'rgba(36,33,59,0.35)', { r: 6 })
    box(ctx, x, y, cw, ch, '#FFFDF7', { stroke: C.ink, line: 2.5, r: 6 })
    label(ctx, RANKS[card.rank], x + 3, y + 10, card.rank === 9 ? 11 : 13, { fill: color, outline: null, align: 'left' })
    suit(ctx, card.suit, x + cw - 9, y + 10, 10, color)
    if (!'JQK'.includes(RANKS[card.rank])) return suit(ctx, card.suit, x + cw / 2, y + ch * 0.62, cw * 0.48, color)
    ctx.save()
    ctx.translate(x + cw / 2, y + ch * 0.64)
    ctx.scale(cw / 48, cw / 48)
    court(ctx, RANKS[card.rank], color === RED ? '#FF8A95' : '#8C9BE8')
    ctx.restore()
  }

  draw(ctx) {
    const s = this.s, t = this.time
    this.flying = this.flying.filter(f => t - f.t < FLY)
    const flying = new Set(this.flying.map(f => f.card))
    const spot = card => {
      for (let c = 0; c < 8; c++) {
        const i = s.cols[c].indexOf(card)
        if (i >= 0) return { x: this.x(c), y: this.cardY(s.cols[c], i) }
      }
      const f = s.cells.indexOf(card)
      if (f >= 0) return { x: this.x(f), y: this.topY }
      return { x: this.x(4 + s.homes.findIndex(p => p.includes(card))), y: this.topY }
    }
    const shake = (src, i = 0) => (this.wrong && t - this.wrong.t < 0.25 && (src.cell !== undefined ? this.wrong.cell === src.cell : this.wrong.col === src.col && this.wrong.i <= i) ? Math.sin(t * 60) * 3 : 0)
    s.cells.forEach((card, f) => { if (card && !flying.has(card)) this.card(ctx, card, this.x(f) + shake({ cell: f }), this.topY) })
    s.homes.forEach((p, h) => {
      const shown = p.filter(c => !flying.has(c))
      if (shown.length) this.card(ctx, shown[shown.length - 1], this.x(4 + h), this.topY)
    })
    s.cols.forEach((col, c) => col.forEach((card, i) => { if (!flying.has(card)) this.card(ctx, card, this.x(c) + shake({ col: c }, i), this.cardY(col, i)) }))
    for (const f of this.flying) {
      const k = Math.min(1, (t - f.t) / FLY), to = spot(f.card)
      this.card(ctx, f.card, f.x + (to.x - f.x) * k, f.y + (to.y - f.y) * k - Math.sin(k * Math.PI) * 20)
    }
    const b = this.undoBtn, can = this.history.length > 0 && !this.done
    box(ctx, b.x, b.y + 4, b.w, b.h, C.ink, { r: 21 })
    box(ctx, b.x, b.y, b.w, b.h, can ? C.cream : '#BDB3A0', { stroke: C.ink, line: 3, r: 21 })
    label(ctx, 'Undo', b.x + b.w / 2, b.y + b.h / 2, 20, { fill: C.ink, outline: null, alpha: can ? 1 : 0.5 })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['HOME', `${s.homes.reduce((n, p) => n + p.length, 0)}/52`] })
  }
}
