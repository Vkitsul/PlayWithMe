// Patience Race: the old patience called Golf, as a race. Both players get the same deal: seven columns of five
// cards and a stock. Move the bottom card of a column onto the pile if it is one higher or one lower (no wrapping
// from king to ace); turn the stock when stuck. Clear the columns first to win; if both run out of stock and moves,
// fewer cards left wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

const NAME = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }
export const COLS = 7, DEPTH = 5

export function deal(random = Math.random) {
  const d = [...Array(52).keys()].map(i => (i % 13) + 1)
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[d[i], d[j]] = [d[j], d[i]]
  }
  return { cols: [...Array(COLS).keys()].map(c => d.slice(c * DEPTH, c * DEPTH + DEPTH)), stock: d.slice(COLS * DEPTH + 1), pile: [d[COLS * DEPTH]] }
}

export const fits = (card, top) => Math.abs(card - top) === 1
export const stuck = g => !g.stock.length && !g.cols.some(c => c.length && fits(c[c.length - 1], g.pile[g.pile.length - 1]))
export const left = g => g.cols.reduce((a, c) => a + c.length, 0)

export class PatienceRace extends Scene {
  get hint() { return 'Move a bottom card onto the pile if it is one higher or lower · tap the stock when stuck · clear the columns first' }

  build() {
    const g = deal()
    this.p = PLAYERS.map(() => ({ cols: g.cols.map(c => [...c]), stock: [...g.stock], pile: [...g.pile], miss: -9, fly: null }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  get cw() { return Math.min((this.W - 20) / COLS - 4, 48) }
  colX(c) { return this.W / 2 + (c - (COLS - 1) / 2) * (this.cw + 4) }
  cardY(r) { return 330 - r * 26 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || stuck(me)) return
    const l = this.lp(x, y, pl), top = me.pile[me.pile.length - 1]
    // The stock, at the left of the pile.
    if (Math.abs(l.x - (this.W / 2 - 60)) < 32 && Math.abs(l.y - 100) < 38 && me.stock.length) {
      me.pile.push(me.stock.shift())
      me.fly = { x: this.W / 2 - 60, y: 100, back: true, t: this.time }
      sfx('tick')
      return this.check()
    }
    const c = [...Array(COLS).keys()].find(k => Math.abs(l.x - this.colX(k)) < this.cw / 2 + 2)
    const col = me.cols[c]
    if (c === undefined || !col?.length || l.y < this.cardY(col.length - 1) - 34 || l.y > this.cardY(0) + 34) return
    if (!fits(col[col.length - 1], top)) {
      me.miss = this.time
      return sfx('thud')
    }
    me.fly = { x: this.colX(c), y: this.cardY(col.length - 1), t: this.time }
    me.pile.push(col.pop())
    sfx('pop')
    buzz(5)
    this.check()
  }

  check() {
    const done = PLAYERS.filter(pl => !left(this.p[pl]))
    if (done.length) return this.finish(done[0])
    if (!PLAYERS.every(pl => stuck(this.p[pl]))) return
    const [a, b] = this.p.map(left)
    this.finish(a === b ? null : a < b ? 0 : 1)
  }

  card(ctx, x, y, rank, a, fill = '#FFFDF7') {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    const red = rank % 2, col = red ? '#E0364F' : C.ink
    box(ctx, -this.cw / 2 + 2, -27, this.cw, 60, 'rgba(36,20,10,0.28)', { r: 7 })
    box(ctx, -this.cw / 2, -30, this.cw, 60, fill, { stroke: C.ink, line: 2.5, r: 7 })
    if (rank) {
      label(ctx, NAME[rank] ?? String(rank), -this.cw * 0.2, -16, 17, { fill: col, outline: null })
      label(ctx, red ? '♥' : '♠', this.cw * 0.24, -16, 13, { fill: col, outline: null })
      label(ctx, red ? '♥' : '♠', 0, 11, 27, { fill: col, outline: null })
    } else {
      box(ctx, -this.cw / 2 + 5, -25, this.cw - 10, 50, 'rgba(255,255,255,0.25)', { stroke: 'rgba(255,255,255,0.6)', line: 2, r: 4 })
      label(ctx, '★', 0, 0, 20, { fill: C.white, outline: null })
    }
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.cols.forEach((col, c) => col.forEach((rank, r) => {
        const p = this.sp(this.colX(c), this.cardY(r), pl)
        this.card(ctx, p.x, p.y, rank, a)
      }))
      const s = this.sp(this.W / 2 - 60, 100, pl), t = this.sp(this.W / 2 + 10, 100, pl)
      for (let k = Math.min(3, Math.ceil(me.stock.length / 5)); k-- > 0;) this.card(ctx, s.x, s.y + k * 3, 0, a, PLAYER_COLOR[pl])
      // The top card flies in from where it lay; one from the stock turns over on the way.
      const shake = this.time - me.miss < 0.3, f = me.fly, u = f ? Math.min(1, (this.time - f.t) / 0.2) : 1, e = 1 - (1 - u) ** 2
      const under = me.pile[me.pile.length - (u < 1 ? 2 : 1)]
      if (under) this.card(ctx, t.x + (shake ? Math.sin(this.time * 60) * 4 : 0), t.y, under, a, shake ? '#FFB3BB' : '#FFFDF7')
      if (u < 1) {
        const p = this.sp(f.x + (this.W / 2 + 10 - f.x) * e, f.y + (100 - f.y) * e, pl), turn = f.back ? Math.cos((1 - e) * Math.PI) : 1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(Math.max(0.05, Math.abs(turn)) * (1 + Math.sin(u * Math.PI) * 0.15), 1 + Math.sin(u * Math.PI) * 0.15)
        this.card(ctx, 0, 0, turn < 0 ? 0 : me.pile[me.pile.length - 1], a, turn < 0 ? PLAYER_COLOR[pl] : '#FFFDF7')
        ctx.restore()
      }
      const q = this.sp(this.W / 2 + 110, 112, pl), q2 = this.sp(this.W / 2 + 110, 88, pl)
      label(ctx, `${left(me)} left`, q.x, q.y, 16, { angle: a })
      label(ctx, stuck(me) ? 'No moves' : `${me.stock.length} in stock`, q2.x, q2.y, 14, { angle: a, alpha: 0.85 })
    }
  }
}
