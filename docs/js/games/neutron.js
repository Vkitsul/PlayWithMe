// Neutron (rules in rules/neutron.js): slide the neutron, then one of your pieces. Neutron on your home row wins.

import { C, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/neutron.js'

const { N, NEUTRON } = rules

export class Neutron extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Each turn: slide the neutron, then a piece, as far as they go · neutron on your own row wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 280) / N, 72)
    this.r = this.cell * 0.38
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, N * k + 16, N * k + 16, '#2A2850', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i), row = Math.floor(i / N)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, row === 0 ? '#3D5A9E' : row === N - 1 ? '#9E3D55' : '#3A3870', { r: 8 })
    }
  }

  piece(ctx, x, y, v, i) {
    if (v !== NEUTRON) return super.piece(ctx, x, y, v, i)
    disc(ctx, x, y, this.r * 0.9, C.yellow, 3)
    label(ctx, '⚛', x, y, this.r * 1.1, { fill: C.ink, outline: null })
  }

  turnText() { return this.s.phase === 'neutron' ? 'Slide the neutron' : 'Slide a piece' }
  status(pl) { return pl === this.s.turn ? (this.s.phase === 'neutron' ? 'Toward your own row!' : 'Then one of yours') : null }
}
