// Isolation (rules in rules/isolation.js): slide like a queen; the square you leave falls away. Stuck loses.

import { C, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/isolation.js'

const { N, GONE } = rules

export class Isolation extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Slide your piece in a straight line, any way · the square you leave falls away · no move and you lose' }

  setup() {
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 260) / N, 60)
    this.r = this.cell * 0.36
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    const k = this.cell
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 9, k - 6, k - 6, '#8A6A9E', { r: 9 })
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, (i + Math.floor(i / N)) % 2 ? '#FFF1C9' : '#FFE3A0', { stroke: C.ink, line: 3, r: 9 })
    }
  }

  draw(ctx) {
    const k = this.cell
    // Fallen squares show the sky through.
    this.s.board.forEach((v, i) => {
      if (v !== GONE) return
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k + 8, '#7CC4F0', { r: 9 })
    })
    // One piece each, so it is always picked.
    if (this.pick === null && !this.walk && !this.over) this.pick = this.s.board.indexOf(this.s.turn)
    super.draw(ctx)
  }

  turnText() { return 'Slide your piece' }
  status(pl) { return `${rules.moves({ ...this.s, turn: pl }).length} moves open to you` }
}
