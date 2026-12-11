// Ninuki (rules in rules/ninuki.js): five in a row, and two stones trapped between yours are taken.

import { C, PLAYER_COLOR, box, disc, seg, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/ninuki.js'

const { N, PAIRS } = rules

export class Ninuki extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get slides() { return false }
  get reach() { return this.cell * 0.72 }
  get hint() { return 'Place stones · trap two of theirs between two of yours to take them · five in a row or five pairs wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 250) / N, 40)
    this.r = this.cell * 0.42
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, s = N * k + 12
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2 + 8, s, s, 'rgba(36,33,59,0.35)', { r: 16 })
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#EBBE7C', { stroke: C.ink, line: 5, r: 16 })
    for (let j = 0; j < N; j++) {
      const a = this.spot(j), b = this.spot((N - 1) * N + j), c = this.spot(j * N), d = this.spot(j * N + N - 1)
      seg(ctx, a.x, a.y, b.x, b.y, '#8A5A2B', 2)
      seg(ctx, c.x, c.y, d.x, d.y, '#8A5A2B', 2)
    }
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r, PLAYER_COLOR[v], 2.5)
    shine(ctx, x, y, this.r)
  }

  played(m, pl, before) {
    for (const i of this.s.caught) {
      const p = this.spot(i)
      this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 12, 6)
    }
    if (this.s.caught.length) this.pop('Pair taken!', { players: [0, 1], size: 28, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  turnText() { return 'Place a stone' }
  status(pl) { return `Pairs taken: you ${this.s.taken[pl]} of ${PAIRS} · them ${this.s.taken[1 - pl]}` }
}
