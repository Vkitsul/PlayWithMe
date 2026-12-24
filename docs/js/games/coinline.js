// Coin Line (rules in rules/coinline.js): take a coin from either end of the line. The bigger total wins.

import { C, PLAYER_COLOR, disc, label, seg, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/coinline.js'

const { COINS } = rules, HALF = COINS / 2

export class CoinLine extends TurnBoard {
  get rules() { return rules }
  get count() { return COINS }
  get slides() { return false }
  get hint() { return 'Take a coin from either end of the line · the bigger total wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / HALF, 56)
    this.r = this.cell * 0.42
  }

  /** The line runs along one row and back along the next. */
  spot(i) {
    const k = i < HALF ? i : COINS - 1 - i
    return { x: this.w / 2 + (k - (HALF - 1) / 2) * this.cell, y: this.midY + (i < HALF ? -0.75 : 0.75) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    // The coins lie in a leather strip that bends round.
    for (const [w, col] of [[this.cell * 1.12 + 8, C.ink], [this.cell * 1.12, '#B5763A'], [this.cell * 0.98, '#C98A4B']]) for (let i = 1; i < COINS; i++) { const a = this.spot(i - 1), b = this.spot(i); seg(ctx, a.x, a.y, b.x, b.y, col, w) }
    for (let i = 0; i < COINS; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, this.r * 0.85, 'rgba(92,52,28,0.35)', 0, false) }
  }

  /** A gold coin with a milled rim; `turn` spins it on its edge. */
  coin(ctx, x, y, v, a, turn = 0) {
    const k = Math.cos(turn)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(Math.max(0.08, Math.abs(k)), 1)
    disc(ctx, 0, 0, this.r, '#FFC93D', 3.5)
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.arc(0, 0, this.r * 0.84, 0, Math.PI * 2)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#D9951E'
    ctx.stroke()
    ctx.setLineDash([])
    disc(ctx, 0, 0, this.r * 0.7, '#FFDD7A', 0, false)
    shine(ctx, 0, 0, this.r)
    label(ctx, String(v), 0, 0, this.r * 1.05, { fill: '#8A5230', outline: null })
    ctx.restore()
  }

  draw(ctx) {
    super.draw(ctx)
    // Coins that were taken spin over to their new owner and pile up there.
    this.got?.forEach((list, pl) => list.forEach((q, i) => {
      const u = Math.min(1, (this.time - q.t) / 0.45), e = 1 - (1 - u) ** 2, to = this.sp(34 + (i % 2) * 5, 118 + i * 7, pl)
      this.coin(ctx, q.x + (to.x - q.x) * e, q.y + (to.y - q.y) * e, q.v, this.angle(pl), u * Math.PI * 4)
    }))
  }

  piece(ctx, x, y, v, i) {
    const end = this.legal().some(m => m.to === i)
    if (end) disc(ctx, x, y, this.r + 6 + Math.sin(this.time * 6) * 1.5, PLAYER_COLOR[this.s.turn], 0, false)
    this.coin(ctx, x, y, v, this.angle(this.s.turn))
  }

  played(m, pl, before) {
    const p = this.spot(m.to)
    this.got ??= [[], []]
    this.got[pl].push({ ...p, v: before.board[m.to], t: this.time })
    this.pop(`+${before.board[m.to]}`, { at: this.lp(p.x, p.y, pl), players: [pl], size: 26, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  turnText() { return 'Take an end coin' }
  status(pl) { return `You ${this.s.score[pl]} · them ${this.s.score[1 - pl]}` }
}
