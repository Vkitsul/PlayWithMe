// Leapfrog (rules in rules/leapfrog.js): jump any pebble over another and take it. The last to jump wins.

import { C, box, disc, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/leapfrog.js'

const { N } = rules

export class Leapfrog extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Jump any pebble over the next one onto an empty square, and take it · whoever makes the last jump wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 260) / N, 62)
    this.r = this.cell * 0.36
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, s = N * k + 18
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2 + 8, s, s, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#C98A4A', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r * 0.9, '#9A6232', 0, false)
    }
  }

  piece(ctx, x, y, v, i) {
    const tone = ['#E9DCC5', '#D9C7A8', '#C8B595'][i % 3]
    disc(ctx, x, y, this.r, tone, 3)
    shine(ctx, x, y, this.r)
  }

  played(m) {
    const p = this.spot(m.over)
    this.puff(p.x, p.y, '#E9DCC5', 12, 6)
  }

  turnText() { return this.pick === null ? 'Pick a pebble' : 'Jump it' }
  status(pl) { return `You took ${this.s.taken[pl]} · ${rules.moves(this.s).length} jumps open` }
}
