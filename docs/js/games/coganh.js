// Carry Chess (rules in rules/coganh.js): Vietnamese cờ gánh, on a board with the lines of alquerque.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/coganh.js'

const { N, SIZE, NEAR, LIMIT } = rules

export class CarryChess extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get hint() { return 'Step between two enemies on a line and both become yours · so do enemies with no free point left · own all sixteen' }

  setup() {
    this.k = (this.w - 100) / (N - 1)
    this.r = 23
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 2) * this.k, y: this.midY + (Math.floor(i / N) - 2) * this.k } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const s = this.k * (N - 1) + 70
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#E3B27A', { stroke: C.ink, line: 6, r: 24 })
    for (const [w, col] of [[9, C.ink], [4, '#FFE9C2']]) NEAR.forEach((to, i) => { for (const j of to) if (j > i) { const a = this.spot(i), b = this.spot(j); seg(ctx, a.x, a.y, b.x, b.y, col, w) } })
    for (let i = 0; i < SIZE; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 7, '#C98A4B', 3, false) }
  }

  played(m, pl, before) {
    const turned = this.s.board.flatMap((v, i) => (v === pl && before.board[i] === 1 - pl ? [i] : []))
    if (!turned.length) return
    for (const i of turned) { const p = this.spot(i); this.puff(p.x, p.y, PLAYER_COLOR[pl], 10, 6) }
    this.pop(`+${turned.length}`, { players: [pl], size: 34, color: C.yellow, hold: 0.3 })
  }

  status(pl) { return `You ${rules.men(this.s, pl)} · them ${rules.men(this.s, 1 - pl)} · ${LIMIT - this.s.plies} moves left` }
}
