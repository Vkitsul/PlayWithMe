// Color Rush: the classic two-player color-matching card game (rules in rules/cards.js).
// Each hand sits at its owner's edge and is face up only on that player's turn.
// When a player is down to one card, both see a button: "Last card!" saves them, "Catch!" makes them draw 2.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label, circle, disc } from '../draw.js'
import { View3D, Pieces, card3, paintTexture } from '../three-kit.js'
import { deck, shuffle, canPlay, effect, WILD } from '../rules/cards.js'

const CARD_COLORS = [C.red, C.yellow, C.green, C.blue]
const COLOR_NAMES = ['Red', 'Yellow', 'Green', 'Blue']
const CW = 54, CH = 80, START_HAND = 7, LIFT = 10
const CORNER = { skip: '⊘', rev: '⇄', d2: '+2', wild: 'W', w4: '+4' }

export class ColorRush extends Scene {
  get countdown() { return false }
  get hint() { return 'Match the color or the symbol · tap the deck to draw' }

  build() {
    this.pile = shuffle(deck())
    this.hands = [[], []]
    for (let k = 0; k < START_HAND; k++) for (const pl of PLAYERS) this.hands[pl].push(this.pile.pop())
    // Start on a number card so no effect hits the first player.
    let top = this.pile.pop()
    while (top.kind !== 'n') {
      this.pile.unshift(top)
      top = this.pile.pop()
    }
    top.angle = 0.05
    this.discard = [top]
    this.color = top.color
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.drawn = null
    this.busy = false
    this.choosing = false
    this.race = null
  }

  get top() { return this.discard[this.discard.length - 1] }
  pileAt() { return { x: this.field.x + this.W / 2 - 44, y: this.midY } }
  discardAt() { return { x: this.field.x + this.W / 2 + 44, y: this.midY } }

  /** Local positions of a hand, fanned across the player's edge. */
  slots(pl) {
    const hand = this.hands[pl], n = hand.length, span = this.W - 24 - CW
    const step = n > 1 ? Math.min(CW + 6, span / (n - 1)) : 0
    const x0 = this.W / 2 - (step * (n - 1)) / 2
    return hand.map((card, k) => {
      const lift = pl === this.turn && !this.over && this.playable(card) ? LIFT : 0
      return { card, x: x0 + k * step, y: 70 + lift }
    })
  }

  playable(card) {
    if (this.choosing || this.busy) return false
    if (this.drawn) return card === this.drawn && canPlay(card, this.top, this.color, this.hands[this.turn])
    return canPlay(card, this.top, this.color, this.hands[this.turn])
  }

  // MARK: Drawing

  drawStatic(ctx) {
    ctx.fillStyle = '#2C6E5A'
    ctx.fillRect(0, 0, this.w, this.h)
    // Felt with a soft lighter oval in the middle.
    const g = ctx.createRadialGradient(this.w / 2, this.midY, 20, this.w / 2, this.midY, this.h * 0.6)
    g.addColorStop(0, '#3C8C72')
    g.addColorStop(1, '#2C6E5A')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, this.w, this.h)
  }

  drawCard(ctx, card, x, y, angle, faceUp, dim = false) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    box(ctx, -CW / 2 + 1.5, -CH / 2 + 3, CW, CH, 'rgba(36,33,59,0.3)', { r: 8 })
    if (!faceUp) {
      box(ctx, -CW / 2, -CH / 2, CW, CH, C.ink, { stroke: C.ink, line: 2.5, r: 8 })
      box(ctx, -CW / 2 + 5, -CH / 2 + 5, CW - 10, CH - 10, null, { stroke: C.cream, line: 2, r: 6 })
      disc(ctx, 0, 0, 13, C.yellow, 2.5, false)
      for (const s of [-1, 1]) disc(ctx, s * 4.5, -2, 2.2, C.ink, 0, false)
    } else {
      box(ctx, -CW / 2, -CH / 2, CW, CH, card.color === WILD ? C.ink : CARD_COLORS[card.color], { stroke: C.ink, line: 2.5, r: 8 })
      box(ctx, -CW / 2 + 4, -CH / 2 + 4, CW - 8, CH - 8, null, { stroke: 'rgba(255,255,255,0.85)', line: 2, r: 6 })
      const mark = card.kind === 'n' ? String(card.n) : CORNER[card.kind]
      label(ctx, mark, -CW / 2 + 11, -CH / 2 + 12, 11)
      label(ctx, mark, CW / 2 - 11, CH / 2 - 12, 11, { angle: Math.PI })
      if (card.kind === 'wild' || card.kind === 'w4') {
        const r = card.kind === 'w4' ? 13 : 16, cy = card.kind === 'w4' ? -6 : 0
        CARD_COLORS.forEach((col, k) => {
          ctx.beginPath()
          ctx.moveTo(0, cy)
          ctx.arc(0, cy, r, (k * Math.PI) / 2 - Math.PI / 2, ((k + 1) * Math.PI) / 2 - Math.PI / 2)
          ctx.fillStyle = col
          ctx.fill()
        })
        circle(ctx, 0, cy, r)
        ctx.strokeStyle = C.white
        ctx.lineWidth = 2.5
        ctx.stroke()
        if (card.kind === 'w4') label(ctx, '+4', 0, 19, 17)
      } else if (card.kind === 'skip') {
        circle(ctx, 0, 0, 13)
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 8
        ctx.stroke()
        ctx.strokeStyle = C.white
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-9, 9)
        ctx.lineTo(9, -9)
        ctx.lineCap = 'round'
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 8
        ctx.stroke()
        ctx.strokeStyle = C.white
        ctx.lineWidth = 4
        ctx.stroke()
      } else {
        label(ctx, card.kind === 'n' ? String(card.n) : CORNER[card.kind], 0, 2, card.kind === 'n' ? 36 : 28)
      }
    }
    if (dim) box(ctx, -CW / 2, -CH / 2, CW, CH, 'rgba(36,33,59,0.45)', { r: 8 })
    ctx.restore()
  }

  passAt() { return { x: this.W / 2, y: 182 } }
  raceAt() { return { x: this.W / 2, y: 236 } }
  colorAt(k) { return { x: this.W / 2 + (k - 1.5) * 58, y: 186 } }

  /** Pool key for how a card looks: its face (and whether it is dimmed), or its back. */
  look(card, faceUp, dim) {
    return faceUp ? `${card.color}${card.kind}${card.n ?? ''}${dim ? 'd' : ''}` : 'back'
  }

  /** 3D cards over the 2D table. Each look is painted once with the 2D card art and reused. */
  cardsPool() {
    if (!this.cards3) {
      this.v3 = new View3D(this, { floor: false })
      this.looks = new Map()
      this.cards3 = new Pieces(this.v3, key => {
        const [card, faceUp, dim] = this.looks.get(key)
        return card3(CW, CH, paintTexture(CW, CH, c => this.drawCard(c, card, CW / 2, CH / 2 - 1.5, 0, faceUp, dim)))
      })
    }
    return this.cards3
  }

  /** Queues a 3D card at a scene point, `lift` above the table, turned by the 2D `angle`. */
  card3D(card, p, angle, faceUp, dim = false, lift = 0) {
    const key = this.look(card, faceUp, dim)
    this.looks.set(key, [card, faceUp, dim])
    this.cardsPool().put(key, p, lift).rotation.y = -angle
  }

  draw(ctx) {
    const t = this.time
    this.cardsPool().begin()
    // Draw pile and discard pile, with a ring in the color in play.
    const pa = this.pileAt(), da = this.discardAt()
    for (let k = 2; k >= 0; k--) this.card3D(null, pa, 0, false, false, (2 - k) * 3)
    label(ctx, String(this.pile.length), pa.x, pa.y + CH / 2 + 14, 13, { outline: null, fill: 'rgba(255,255,255,0.7)' })
    label(ctx, String(this.pile.length), pa.x, pa.y - CH / 2 - 14, 13, { outline: null, fill: 'rgba(255,255,255,0.7)', angle: Math.PI })
    box(ctx, da.x - CW / 2 - 9, da.y - CH / 2 - 9, CW + 18, CH + 18, null,
      { stroke: CARD_COLORS[this.color] ?? C.white, line: 5 + Math.sin(t * 4), r: 13 })
    const shown = this.discard.filter(c => !(c.arrive > t)).slice(-3)
    shown.forEach((c, k) => this.card3D(c, da, c.angle, true, false, k * 3))

    for (const pl of PLAYERS) {
      const mine = pl === this.turn && !this.over
      this.slots(pl).forEach((s, k) => {
        if (s.card.arrive > t) return
        // Later cards sit a hair higher so overlapping cards never flicker; playable ones rise up.
        const lift = k * 0.5 + (s.y > 70 ? 8 : 0)
        this.card3D(s.card, this.sp(s.x, s.y, pl), this.angle(pl), mine || this.over, mine && !this.playable(s.card) && !this.choosing, lift)
      })
    }
    this.v3.draw(ctx)
    for (const pl of PLAYERS) {
      const mine = pl === this.turn && !this.over
      this.local(ctx, pl, () => {
        ctx.globalAlpha = mine ? 0.75 + 0.25 * Math.sin(t * 5) : 0.15
        box(ctx, this.W * 0.25, -this.field.y + 6, this.W * 0.5, 8, PLAYER_COLOR[pl], { r: 4 })
        ctx.globalAlpha = 1
      })
      if (this.over) continue
      const status = !mine ? 'Waiting…' : this.choosing ? 'Pick a color' : this.drawn && !this.busy ? 'Play it or pass' : 'Your turn'
      const sp = this.sp(this.W / 2, 140, pl)
      label(ctx, status, sp.x, sp.y, 20, { angle: this.angle(pl), fill: mine ? C.white : 'rgba(255,255,255,0.5)', outline: mine ? C.ink : null })
      if (mine && this.choosing) {
        CARD_COLORS.forEach((col, k) => {
          const c = this.colorAt(k), p = this.sp(c.x, c.y, pl)
          disc(ctx, p.x, p.y, 22, col, 3)
        })
      }
      if (mine && this.drawn && !this.busy && !this.choosing) this.button(ctx, 'Pass', this.passAt(), pl, C.white, 110)
      if (this.race) {
        const owner = pl === this.race.pl
        this.button(ctx, owner ? 'Last card!' : 'Catch!', this.raceAt(), pl, owner ? C.yellow : C.pink)
      }
    }
  }

  // MARK: Actions

  near(l, c, w, h) { return Math.abs(l.x - c.x) < w / 2 && Math.abs(l.y - c.y) < h / 2 }

  touchDown(id, x, y, pl) {
    if (this.over) return
    const l = this.lp(x, y, pl)
    if (this.race && this.near(l, this.raceAt(), 150, 46)) {
      if (pl === this.race.pl) {
        this.pop('Safe!', { players: [pl], size: 36, color: C.yellow, hold: 0.4 })
        this.race = null
      } else this.catchOut()
      return
    }
    if (pl !== this.turn || this.busy) return
    if (this.choosing) {
      const k = [0, 1, 2, 3].find(k => Math.hypot(l.x - this.colorAt(k).x, l.y - this.colorAt(k).y) < 26)
      if (k !== undefined) this.pickColor(k)
      return
    }
    if (this.drawn && this.near(l, this.passAt(), 110, 46)) return this.nextTurn()
    const pa = this.pileAt()
    if (!this.drawn && Math.abs(x - pa.x) < CW / 2 + 8 && Math.abs(y - pa.y) < CH / 2 + 8) return this.drawOne()
    const slots = this.slots(pl)
    for (let k = slots.length - 1; k >= 0; k--) {
      if (this.near(l, slots[k], CW, CH)) return this.tryPlay(slots[k].card, slots[k])
    }
  }

  /** The other player acting ends the chance to catch someone on one card. */
  settleRace() {
    if (this.race && this.race.pl !== this.turn) this.race = null
  }

  tryPlay(card, slot) {
    const pl = this.turn
    if (!this.playable(card)) {
      buzz(30)
      return
    }
    this.settleRace()
    const hand = this.hands[pl]
    hand.splice(hand.indexOf(card), 1)
    this.drawn = null
    card.angle = this.angle(pl) + (Math.random() - 0.5) * 0.5
    this.fly(card, this.sp(slot.x, slot.y, pl), this.discardAt(), card.angle, true)
    this.discard.push(card)
    buzz(12)
    if (card.color === WILD) this.choosing = true
    else {
      this.color = card.color
      this.resolve(card)
    }
  }

  pickColor(k) {
    this.choosing = false
    this.color = k
    this.pop(COLOR_NAMES[k], { size: 34, color: CARD_COLORS[k], hold: 0.4 })
    this.resolve(this.top)
  }

  resolve(card) {
    const pl = this.turn, opp = other(pl), hand = this.hands[pl]
    if (!hand.length) {
      this.pop('Out of cards!', { players: [pl], size: 40, color: C.yellow, hold: 1 })
      this.finish(pl)
      return
    }
    if (hand.length === 1) this.race = { pl }
    const e = effect(card)
    if (e.draw) {
      this.give(opp, e.draw)
      this.pop(`+${e.draw}`, { players: [opp], size: 56, color: C.yellow })
    }
    if (e.skip) {
      if (!e.draw) this.pop('Skipped!', { players: [opp], size: 36 })
      this.pop('Go again!', { players: [pl], size: 32, color: C.yellow, hold: 0.4 })
    } else this.nextTurn()
  }

  drawOne() {
    const pl = this.turn
    this.settleRace()
    const card = this.take()
    if (!card) return this.nextTurn()
    this.hands[pl].push(card)
    this.fly(card, this.pileAt(), null, this.angle(pl), true, pl)
    this.drawn = card
    buzz(10)
    if (!canPlay(card, this.top, this.color, this.hands[pl])) {
      this.busy = true
      this.pop('No match', { players: [pl], size: 30, hold: 0.3 })
      this.after(0.8, () => this.nextTurn())
    }
  }

  catchOut() {
    const pl = this.race.pl
    this.race = null
    this.give(pl, 2)
    this.pop('Caught! +2', { players: [pl], size: 40, color: C.yellow })
    this.pop('Gotcha!', { players: [other(pl)], size: 40, color: C.yellow, hold: 0.4 })
    buzz(40)
  }

  nextTurn() {
    this.turn = other(this.turn)
    this.drawn = null
    this.busy = false
  }

  give(pl, n) {
    for (let k = 0; k < n; k++) {
      const card = this.take()
      if (!card) return
      this.hands[pl].push(card)
      card.arrive = this.time + 0.25 + k * 0.12
      this.after(k * 0.12, () => this.fly(card, this.pileAt(), null, this.angle(pl), false, pl))
    }
  }

  /** Top of the draw pile; when it runs out, the discards (except the top card) are shuffled back. */
  take() {
    if (!this.pile.length) {
      const top = this.discard.pop()
      this.pile = shuffle(this.discard)
      this.discard = [top]
    }
    return this.pile.pop() ?? null
  }

  /** A card sliding from `from` to `to` (or to the end of `pl`'s hand). Hidden at its destination until it lands. */
  fly(card, from, to, angle, faceUp, pl) {
    const dest = to ?? (() => {
      const slots = this.slots(pl)
      const s = slots[slots.length - 1]
      return this.sp(s.x, s.y, pl)
    })()
    const t0 = this.time
    card.arrive = Math.max(card.arrive ?? 0, t0 + 0.25)
    const show = faceUp && (pl === undefined || pl === this.turn)
    this.fx.push({
      t0, dur: 0.25,
      draw: (ctx, t) => {
        const k = 1 - (1 - t / 0.25) ** 2
        this.drawCard(ctx, card, from.x + (dest.x - from.x) * k, from.y + (dest.y - from.y) * k, angle * k, show)
      },
    })
  }
}
