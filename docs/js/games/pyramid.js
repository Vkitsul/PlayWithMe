// Pyramid, an old patience: take away two uncovered cards that add up to 13 (jacks count 11, queens 12); kings go
// on their own. The deck's turned card can pair too. Three times through the deck.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'
import { Klondike } from './klondike.js'

const ROWS = 7, PASSES = 3
const at = (r, i) => (r * (r + 1)) / 2 + i
const rowOf = k => Math.floor((Math.sqrt(8 * k + 1) - 1) / 2)

export function deal(random = Math.random) {
  const deck = shuffle([...Array(52).keys()].map(i => ({ rank: i % 13, suit: Math.floor(i / 13), up: true })), random)
  return { pyr: deck.splice(0, 28), stock: deck, waste: [], passes: 1 }
}

/** Whether pyramid card k has nothing left on top of it. */
export function free(pyr, k) {
  if (!pyr[k]) return false
  const r = rowOf(k), i = k - at(r, 0)
  return r === ROWS - 1 || (!pyr[at(r + 1, i)] && !pyr[at(r + 1, i + 1)])
}

export const value = card => card.rank + 1

/** Any pair or king to take, among the free cards and the turned card. */
export function canTake(s) {
  const open = s.pyr.filter((c, k) => free(s.pyr, k))
  if (s.waste.length) open.push(s.waste[s.waste.length - 1])
  return open.some(a => value(a) === 13 || open.some(b => b !== a && value(a) + value(b) === 13))
}

export class Pyramid extends Solo {
  get hint() { return 'Tap two open cards that make 13 · kings go alone · tap the deck to turn one' }

  build() {
    const a = this.area
    this.cw = Math.min(56, Math.floor((a.w - 6 * 4 - 8) / 7))
    this.ch = Math.round(this.cw * 1.4)
    this.topY = a.y + 14
    this.deckY = Math.min(a.y + a.h - this.ch - 30, this.topY + 6 * this.ch * 0.52 + this.ch + 40)
    this.s = deal()
    this.score = 0
    this.pick = null
    this.gone = []
    this.done = false
  }

  /** Card corner of pyramid card k. */
  spot(k) {
    const r = rowOf(k), i = k - at(r, 0)
    return { x: this.w / 2 + (i - r / 2) * (this.cw + 4) - this.cw / 2, y: this.topY + r * this.ch * 0.52 }
  }

  get deck() { return { x: this.w / 2 - this.cw - 14, y: this.deckY } }
  get pile() { return { x: this.w / 2 + 14, y: this.deckY } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'tea', 'tables')
    box(ctx, this.field.x + 2, this.topY - 10, this.field.w - 4, this.deckY + this.ch + 16 - this.topY, 'rgba(60,90,50,0.45)', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 18 })
    for (const p of [this.deck, this.pile]) box(ctx, p.x, p.y, this.cw, this.ch, null, { stroke: 'rgba(255,255,255,0.4)', line: 2, r: 7 })
  }

  card(ctx, card, x, y, o) { Klondike.prototype.card.call(this, ctx, card, x, y, o) }

  hit(x, y, p) { return x >= p.x && x <= p.x + this.cw && y >= p.y && y <= p.y + this.ch }

  touchDown(id, x, y) {
    if (this.done) return
    const s = this.s
    if (this.hit(x, y, this.deck)) return this.turn()
    if (s.waste.length && this.hit(x, y, this.pile)) return this.choose({ waste: true })
    // Lower rows lie on top, so look from the bottom up.
    for (let k = 27; k >= 0; k--) if (s.pyr[k] && this.hit(x, y, this.spot(k))) return free(s.pyr, k) ? this.choose({ k }) : buzz(4)
    this.pick = null
  }

  cardOf(p) { return p.waste ? this.s.waste[this.s.waste.length - 1] : this.s.pyr[p.k] }
  where(p) { return p.waste ? this.pile : this.spot(p.k) }

  choose(p) {
    const card = this.cardOf(p)
    if (value(card) === 13) return this.take([p])
    const q = this.pick
    if (q && (q.waste ? p.waste : q.k === p.k)) return (this.pick = null)
    if (q && value(this.cardOf(q)) + value(card) === 13) return this.take([q, p])
    this.pick = p
    sfx('tick')
    buzz(5)
  }

  take(ps) {
    const s = this.s
    for (const p of ps) {
      const card = this.cardOf(p), at0 = this.where(p)
      this.gone.push({ card, x: at0.x, y: at0.y, t: this.time })
      if (p.waste) s.waste.pop()
      else s.pyr[p.k] = null
      this.score += p.waste ? 2 : 5
    }
    this.pick = null
    sfx('pop')
    buzz(10)
    this.bumpHud()
    if (s.pyr.every(c => !c)) {
      this.done = true
      const bonus = 100 + Math.max(0, 200 - Math.round(this.elapsed)) + 30 * s.stock.length
      this.score += bonus
      this.confetti(this.w / 2, this.topY + this.ch, [C.yellow, C.white, '#E8303F', C.blue], 50)
      this.say(`Pyramid cleared! +${bonus}`, this.w / 2, this.h / 2, { size: 32, color: C.yellow, hold: 0.8 })
      return this.after(1.6, () => this.finish(this.score))
    }
    this.check()
  }

  turn() {
    const s = this.s
    this.pick = null
    if (s.stock.length) {
      s.waste.push(s.stock.pop())
      sfx('tap')
    } else if (s.waste.length && s.passes < PASSES) {
      s.stock = s.waste.reverse()
      s.waste = []
      s.passes++
      sfx('splat')
      this.say(`Pass ${s.passes} of ${PASSES}`, this.w / 2, this.deckY - 14, { size: 26, hold: 0.3 })
    } else return this.end('Well played')
    this.check()
  }

  check() {
    const s = this.s
    if (!s.stock.length && (s.passes >= PASSES || !s.waste.length) && !canTake(s)) this.end('No more pairs')
  }

  end(text) {
    if (this.done) return
    this.done = true
    this.say(text, this.w / 2, this.h / 2, { size: 32, hold: 0.6 })
    this.after(1.4, () => this.finish(this.score))
  }

  draw(ctx) {
    const s = this.s, t = this.time
    s.pyr.forEach((card, k) => {
      if (!card) return
      const p = this.spot(k), open = free(s.pyr, k), picked = this.pick && !this.pick.waste && this.pick.k === k
      this.card(ctx, card, p.x, p.y - (picked ? 8 : 0), { glow: picked })
      if (!open) box(ctx, p.x, p.y, this.cw, this.ch, 'rgba(36,33,59,0.28)', { r: 7 })
    })
    const d = this.deck, w = this.pile
    if (s.stock.length) for (let k = Math.min(3, s.stock.length) - 1; k >= 0; k--) this.card(ctx, { up: false }, d.x - k * 2, d.y - k * 2)
    else {
      const again = s.waste.length && s.passes < PASSES
      label(ctx, again ? '↻' : 'End', d.x + this.cw / 2, d.y + this.ch / 2, again ? 26 : 16, { alpha: 0.8 })
    }
    label(ctx, `${s.stock.length}`, d.x + this.cw / 2, d.y + this.ch + 12, 12)
    if (s.waste.length > 1) this.card(ctx, s.waste[s.waste.length - 2], w.x, w.y)
    if (s.waste.length) {
      const picked = this.pick?.waste
      this.card(ctx, s.waste[s.waste.length - 1], w.x, w.y - (picked ? 8 : 0), { glow: picked })
    }
    this.gone = this.gone.filter(g => t - g.t < 0.4)
    for (const g of this.gone) {
      const k = (t - g.t) / 0.4
      ctx.save()
      ctx.globalAlpha = 1 - k
      this.card(ctx, g.card, g.x + k * 60 * (g.x > this.w / 2 ? 1 : -1), g.y - Math.sin(k * Math.PI) * 50 - k * 40)
      ctx.restore()
    }
    blob(ctx, this.w / 2 + this.cw + 52, d.y + this.ch * 0.6, 18, C.blue, { mood: this.done && s.pyr.some(c => c) ? 'sad' : 'happy', blink: t % 3.6 > 3.48, look: { x: w.x, y: w.y } })
    this.drawHud(ctx, this.score, { extra: ['PASS', `${s.passes}/${PASSES}`] })
  }
}
