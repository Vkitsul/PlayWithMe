// Los Alamos Chess (rules in rules/losalamos.js): chess on six by six squares without bishops.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/losalamos.js'

const { N } = rules
// The last character asks phones for the plain sign instead of a little picture.
const SIGN = { k: '♚︎', q: '♛︎', r: '♜︎', n: '♞︎', p: '♟︎' }

export class LosAlamos extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Chess without bishops on a small board · pawns go one step and become queens · checkmate wins' }

  setup() {
    this.k = Math.min(60, (this.w - 24) / N)
    this.r = this.k * 0.42
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.k, y: this.midY - (Math.floor(i / N) - (N - 1) / 2) * this.k } }

  drawStatic(ctx) {
    this.ground(ctx, 'lab')
    const s = N * this.k + 18
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#8A5A3C', { stroke: C.ink, line: 6, r: 14 })
    for (let i = 0; i < N * N; i++) { const p = this.spot(i); box(ctx, p.x - this.k / 2, p.y - this.k / 2, this.k, this.k, ((i % N) + Math.floor(i / N)) % 2 ? '#F7E7C3' : '#C98F5E') }
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r, PLAYER_COLOR[v.pl], 4)
    label(ctx, SIGN[v.t], x, y, this.r * 1.5, { angle: this.angle(v.pl), fill: C.white, outline: null })
  }

  played(m, pl, before) {
    if (before.board[m.to]) { const p = this.spot(m.to); this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 14, 7) }
    this.danger = rules.check(this.s.board, this.s.turn)
    if (this.danger) this.pop(rules.moves(this.s).length ? 'Check!' : 'Checkmate!', { size: 34, color: C.yellow, hold: 0.4 })
  }

  status(pl) { return this.danger && pl === this.s.turn && !this.over ? 'Your king is in check!' : 'Checkmate wins' }
}
