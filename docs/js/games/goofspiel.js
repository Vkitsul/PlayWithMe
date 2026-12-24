// Bid for It, the old game of Goofspiel: nine prizes worth one to nine come up one by one. Both choose a card from one to nine in
// secret; the higher one takes the prize, and both cards are gone. Equal cards leave the prize on the table for the next bid. Most
// points win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const TOP = 9
const W = 38, H = 54

export function prizes(random = Math.random) {
  const a = [...Array(TOP).keys()].map(k => k + 1)
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** What a bid brings: the winner (or -1) and the prizes still lying there. */
export const settle = (pot, [a, b]) => (a === b ? { who: -1, pot } : { who: a > b ? 0 : 1, pot: [] })

export class Goofspiel extends Scene {
  get countdown() { return false }
  get hint() { return 'Both pick a card in secret · the higher takes the prize · every card only once · most points win' }

  build() {
    this.deck = prizes()
    this.pot = [this.deck.shift()]
    this.sum = [0, 0]
    this.hands = PLAYERS.map(() => [...Array(TOP).keys()].map(k => k + 1))
    this.bid = [null, null]
    this.shown = false
  }

  at(v) { return { x: this.W / 2 + (v - 5) * 41, y: 92 } }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (!this.live || this.over || this.shown || this.bid[pl] !== null) return
    const v = this.hands[pl].find(k => Math.abs(this.at(k).x - l.x) < 20.5 && Math.abs(this.at(k).y - l.y) < 34)
    if (!v) return
    this.bid[pl] = v
    sfx('tap')
    buzz(8)
    if (this.bid.includes(null)) return
    this.shown = true
    this.shownAt = this.time
    const { who, pot } = settle(this.pot, this.bid)
    this.taker = who
    const worth = this.pot.reduce((s, p) => s + p, 0)
    this.after(0.35, () => sfx(who < 0 ? 'thud' : 'pop'))
    if (who >= 0) {
      this.sum[who] += worth
      this.pop(`+${worth}`, { players: [who], size: 40, color: C.yellow, at: { x: this.W / 2, y: 172 }, hold: 0.8 })
    } else this.pop('Equal! It stays', { players: PLAYERS, size: 26, color: C.white, at: { x: this.W / 2, y: 180 }, hold: 0.8 })
    this.after(1.9, () => {
      this.hands = this.hands.map((h, p) => h.filter(k => k !== this.bid[p]))
      this.bid = [null, null]
      this.shown = false
      this.pot = pot
      if (this.deck.length) return this.pot.push(this.deck.shift())
      const [a, b] = this.sum
      this.finish(a === b ? null : a > b ? 0 : 1)
    })
  }

  card(ctx, p, a, v, color, big = 1) {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    ctx.scale(big, big)
    box(ctx, -W / 2, -H / 2, W, H, v ? '#FFFDF7' : color, { stroke: C.ink, line: 3, r: 8 })
    if (v) {
      box(ctx, -W / 2 + 4, -H / 2 + 4, W - 8, H - 8, 'rgba(0,0,0,0)', { stroke: `${color}66`, line: 2, r: 5 })
      label(ctx, `${v}`, 0, -5, 26, { fill: color, outline: null })
      for (let k = 0; k < Math.min(3, Math.ceil(v / 3)); k++) disc(ctx, (k - (Math.min(3, Math.ceil(v / 3)) - 1) / 2) * 9, 17, 3.6, C.yellow, 1.8, false)
    } else {
      box(ctx, -W / 2 + 5, -H / 2 + 5, W - 10, H - 10, 'rgba(255,255,255,0.22)', { stroke: 'rgba(255,255,255,0.6)', line: 2, r: 5 })
      label(ctx, '?', 0, 0, 26)
    }
    ctx.restore()
  }

  draw(ctx) {
    // Prizes in the middle, the newest one biggest.
    this.pot.forEach((v, k) => {
      // A money bag's worth of gold; once the bids are shown it flies to whoever took it.
      const go = this.shown && this.taker >= 0 ? Math.max(0, Math.min(1, (this.time - this.shownAt - 0.9) / 0.6)) : 0, e = go * go, to = go ? this.sp(this.W / 2, 20, this.taker) : null
      const x0 = this.w / 2 + (k - (this.pot.length - 1) / 2) * 66, x = x0 + (to ? (to.x - x0) * e : 0), y = this.midY + (to ? (to.y - this.midY) * e : 0), r = (29 + Math.sin(this.time * 4 + k) * 1.2) * (1 - e * 0.5)
      for (let q = 0; q < 8; q++) { const t = (q / 8) * Math.PI * 2 + this.time * 0.5; seg(ctx, x + Math.cos(t) * (r + 5), y + Math.sin(t) * (r + 5), x + Math.cos(t) * (r + 13), y + Math.sin(t) * (r + 13), 'rgba(255,220,110,0.8)', 5) }
      disc(ctx, x + 2, y + 6, r, 'rgba(36,20,10,0.35)', 0, false)
      disc(ctx, x, y, r, '#FFC93D', 5, false)
      disc(ctx, x, y, r * 0.78, '#FFDF7E', 2.5, false)
      shine(ctx, x, y, r)
      // Once for each reader.
      for (const pl of PLAYERS) label(ctx, `${v}`, x, y + (pl ? -11 : 11), 21, { angle: this.angle(pl) })
    })
    for (const pl of PLAYERS) {
      const a = this.angle(pl), t = this.sp(this.W / 2, 34, pl), u = this.sp(this.W / 2, 150, pl), b = this.sp(this.W / 2, 252, pl)
      for (const v of this.hands[pl]) if (!this.shown || v !== this.bid[pl]) { const q = this.at(v); this.card(ctx, this.sp(q.x, q.y, pl), a, v, PLAYER_COLOR[pl]) }
      if (this.bid[pl] !== null) {
        const u = this.shown ? Math.min(1, (this.time - this.shownAt) / 0.35) : 0, won = this.shown && this.taker === pl
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.scale(Math.max(0.05, Math.abs(Math.cos(u * Math.PI))), 1)
        this.card(ctx, { x: 0, y: 0 }, a, u > 0.5 ? this.bid[pl] : null, PLAYER_COLOR[pl], 1.5 + (won ? Math.abs(Math.sin(this.time * 7)) * 0.12 : 0))
        ctx.restore()
      }
      label(ctx, this.over ? '' : this.shown ? '' : this.bid[pl] === null ? `Bid for ${this.pot.reduce((s, p) => s + p, 0)}!` : 'Waiting…', u.x, u.y, 21, { angle: a, fill: C.yellow })
      label(ctx, `You ${this.sum[pl]} · them ${this.sum[1 - pl]} · ${this.deck.length} prizes to come`, t.x, t.y, 17, { angle: a })
    }
  }
}
