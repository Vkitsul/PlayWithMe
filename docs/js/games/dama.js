// Dama (rules in rules/dama.js): Turkish draughts. Step forward or sideways, take by jumping, kings fly.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/dama.js'

const { N } = rules

export class Dama extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Step forward or sideways · jump to take, and keep jumping · you must take the most you can · the far row makes a king' }

  setup() {
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 250) / N, 52)
    this.r = this.cell * 0.38
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const k = this.cell, s = N * k + 16
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#8A5230', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2, p.y - k / 2, k, k, (i + Math.floor(i / N)) % 2 ? '#F2D9AE' : '#D9B27C')
    }
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r, PLAYER_COLOR[v.pl], 3)
    disc(ctx, x, y, this.r * 0.62, 'rgba(255,255,255,0.25)', 0, false)
    if (v.king) label(ctx, '♛', x, y, this.r * 1.1, { fill: '#FFD64A', outline: C.ink, angle: this.angle(v.pl) })
  }

  played(m, pl) {
    for (const i of m.taken) {
      const p = this.spot(i)
      this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 12, 6)
    }
  }

  status(pl) {
    const mine = this.s.board.filter(v => v !== -1 && v.pl === pl).length, must = this.s.turn === pl && this.legal().some(m => m.taken.length)
    return must ? `You must take · ${mine} pieces` : `${mine} pieces`
  }
}
