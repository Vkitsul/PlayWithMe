// Speed, the two-player card race: no turns. Tap a card in your hand to play it on a middle pile when it is one
// higher or one lower (kings and aces wrap). Your hand refills from your pile. When nobody can play, the side
// stacks flip a new card onto each pile. First to get rid of all their cards wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { shuffle } from '../solo.js'
import { suit } from './golf.js'

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], RED = '#E8303F', HAND = 5, FLY = 0.16, STUCK = 1.2

/** One step apart, with the king and the ace next to each other. */
export const fits = (a, b) => !!a && !!b && (Math.abs(a.rank - b.rank) === 1 || Math.abs(a.rank - b.rank) === 12)

/** 15 cards in each pile, 5 in each hand, 5 in each side stack, 1 to start each middle pile. */
export function deal(random = Math.random) {
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ rank: i % 13, suit: Math.floor(i / 13) })), random)
  return {
    piles: [deck.splice(0, 15), deck.splice(0, 15)],
    hands: [deck.splice(0, HAND), deck.splice(0, HAND)],
    side: [deck.splice(0, 5), deck.splice(0, 5)],
    middle: [[deck.pop()], [deck.pop()]],
  }
}

export const cardsLeft = (s, pl) => s.piles[pl].length + s.hands[pl].filter(Boolean).length

export const canPlay = (s, pl) => s.hands[pl].some(c => s.middle.some(m => fits(c, m[m.length - 1])))

export class Speed extends Scene {
  get hint() { return 'Tap a card one higher or lower than a middle pile · empty your hand first' }

  build() {
    this.s = deal()
    this.cw = Math.min(62, (this.W - 46) / 5.5)
    this.ch = this.cw * 1.42
    this.fly = [null, null]
    this.wrong = [-9, -9]
    this.stuckAt = null
  }

  /** Middle piles and side stacks, in screen space. */
  pileAt(k) { return { x: this.w / 2 + (k ? 1 : -1) * (this.cw * 0.62 + 6), y: this.midY } }
  sideAt(k) { return { x: this.w / 2 + (k ? 1 : -1) * (this.cw * 1.95 + 10), y: this.midY } }
  slotAt(pl, k) { return this.sp(this.W / 2 + (k - 2) * (this.cw + 8), 60 + this.ch / 2, pl) }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const s = this.s
    for (let k = 0; k < HAND; k++) {
      const c = s.hands[pl][k], p = this.slotAt(pl, k)
      if (!c || Math.abs(x - p.x) > this.cw / 2 + 4 || Math.abs(y - p.y) > this.ch / 2 + 6) continue
      const ok = [0, 1].filter(m => fits(c, s.middle[m][s.middle[m].length - 1]))
      if (!ok.length) {
        this.wrong[pl] = this.time
        buzz(20)
        return sfx('tick')
      }
      // Both fit: the pile on the side of the card.
      const m = ok.length > 1 ? (x < this.w / 2 ? 0 : 1) : ok[0]
      s.middle[m].push(c)
      s.hands[pl][k] = s.piles[pl].pop() ?? null
      this.fly[m] = { from: p, t0: this.time, angle: this.angle(pl) }
      this.stuckAt = null
      sfx('tap')
      buzz(6)
      if (!cardsLeft(s, pl)) {
        this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
        this.pop('Out of cards!', { players: [pl], size: 36, color: C.yellow, hold: 1 })
        this.finish(pl)
      }
      return
    }
  }

  tick() {
    const s = this.s
    if (this.over || canPlay(s, 0) || canPlay(s, 1)) return void (this.stuckAt = null)
    this.stuckAt ??= this.time
    if (this.time - this.stuckAt < STUCK) return
    this.stuckAt = null
    if (!s.side[0].length) {
      // Out of side cards: everything under the two tops is shuffled into new side stacks.
      const rest = shuffle(s.middle.flatMap(m => m.splice(0, m.length - 1)))
      s.side = [rest.slice(0, Math.ceil(rest.length / 2)), rest.slice(Math.ceil(rest.length / 2))]
      if (!s.side[1].length) {
        // Nothing left to flip: fewer cards wins.
        const a = cardsLeft(s, 0), b = cardsLeft(s, 1)
        return this.finish(a === b ? null : a < b ? 0 : 1)
      }
    }
    for (const m of [0, 1]) if (s.side[m].length) {
      s.middle[m].push(s.side[m].pop())
      this.fly[m] = { from: this.sideAt(m), t0: this.time, angle: 0 }
    }
    sfx('pop')
    this.pop('Flip!', { players: PLAYERS, size: 30, color: C.white, at: { x: this.W / 2, y: this.H - this.ch * 0.9 }, hold: 0.2 })
  }

  /** A card centered on (x, y), turned by `angle`; middle cards show their corner at both ends. */
  card(ctx, card, x, y, angle = 0, { back = false, both = false } = {}) {
    const { cw, ch } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    box(ctx, -cw / 2 + 1, -ch / 2 + 3, cw, ch, 'rgba(36,33,59,0.35)', { r: 8 })
    if (back) {
      box(ctx, -cw / 2, -ch / 2, cw, ch, '#5B4FA8', { stroke: C.ink, line: 2.5, r: 8 })
      box(ctx, -cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, null, { stroke: 'rgba(255,255,255,0.5)', line: 2, r: 5 })
      suit(ctx, 0, 0, 0, cw * 0.4, 'rgba(255,255,255,0.45)')
    } else {
      const color = card.suit < 2 ? RED : C.ink, size = Math.min(20, cw * 0.32)
      box(ctx, -cw / 2, -ch / 2, cw, ch, '#FFFDF7', { stroke: C.ink, line: 2.5, r: 8 })
      for (const turn of both ? [0, Math.PI] : [0]) {
        ctx.save()
        ctx.rotate(turn)
        label(ctx, RANKS[card.rank], -cw / 2 + size * 0.62, -ch / 2 + size * 0.75, size, { fill: color, outline: null })
        ctx.restore()
      }
      suit(ctx, card.suit, 0, both ? 0 : ch * 0.1, cw * 0.5, color)
    }
    ctx.restore()
  }

  draw(ctx) {
    const s = this.s, t = this.time
    for (const m of [0, 1]) {
      const sp = this.sideAt(m), n = s.side[m].length
      for (let k = Math.min(3, n) - 1; k >= 0; k--) this.card(ctx, null, sp.x - k * 2, sp.y - k * 2, Math.PI / 2, { back: true })
      const p = this.pileAt(m), pile = s.middle[m], f = this.fly[m], top = pile[pile.length - 1]
      const k = f ? Math.min(1, (t - f.t0) / FLY) : 1
      if (k < 1 && pile.length > 1) this.card(ctx, pile[pile.length - 2], p.x, p.y, 0, { both: true })
      if (top) this.card(ctx, top, f && k < 1 ? f.from.x + (p.x - f.from.x) * k : p.x, f && k < 1 ? f.from.y + (p.y - f.from.y) * k : p.y, f && k < 1 ? f.angle * (1 - k) : 0, { both: true })
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), shake = t - this.wrong[pl] < 0.25 ? Math.sin(t * 70) * 4 : 0
      s.hands[pl].forEach((c, k) => {
        if (!c) return
        const p = this.slotAt(pl, k), hot = s.middle.some(m => fits(c, m[m.length - 1]))
        this.card(ctx, c, p.x + shake, p.y - (hot ? (pl ? -5 : 5) : 0), a)
      })
      const q = this.sp(this.W / 2, 60 + this.ch + 22, pl)
      label(ctx, `${cardsLeft(s, pl)} cards to go · ${s.piles[pl].length} in your pile`, q.x, q.y, 15, { angle: a, alpha: 0.9 })
    }
    if (this.stuckAt !== null && !this.over) {
      const q = this.sp(this.W / 2, this.H - this.ch * 0.9, 0)
      label(ctx, 'Nobody can play…', q.x, q.y, 18, { alpha: 0.8 })
    }
  }
}
