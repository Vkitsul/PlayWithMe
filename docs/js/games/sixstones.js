// Six Stones (rules in rules/sixstones.js): two stones a turn, six in a row wins.

import { C, PLAYER_COLOR, box, disc, seg, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/sixstones.js'

const { N } = rules

export class SixStones extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get slides() { return false }
  get reach() { return this.cell * 0.72 }
  get hint() { return 'Place two stones a turn (the very first turn, one) · six in a row wins' }

  setup() {
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 250) / N, 34)
    this.r = this.cell * 0.42
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, s = N * k + 12
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#EBBE7C', { stroke: C.ink, line: 5, r: 16 })
    for (let j = 0; j < N; j++) {
      const a = this.spot(j), b = this.spot((N - 1) * N + j), c = this.spot(j * N), d = this.spot(j * N + N - 1)
      seg(ctx, a.x, a.y, b.x, b.y, '#8A5A2B', 1.5)
      seg(ctx, c.x, c.y, d.x, d.y, '#8A5A2B', 1.5)
    }
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r, PLAYER_COLOR[v], 2)
    shine(ctx, x, y, this.r)
  }

  turnText() { return this.s.left === 2 ? 'Place two stones' : 'One more stone' }
}
