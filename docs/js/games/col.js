// Col (rules in rules/col.js): color a square, never next to your own color. Color the last one to win.

import { C, PLAYER_COLOR, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/col.js'

const { COLS, ROWS } = rules

export class Col extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get hint() { return 'Color a square, never beside one of your own · color the last square to win' }

  setup() {
    this.cell = Math.min((this.W - 24) / COLS, (this.field.h - 260) / ROWS, 64)
    this.r = this.cell * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    const k = this.cell, a = this.spot((ROWS - 1) * COLS)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, COLS * k + 16, ROWS * k + 16, '#7A5A3A', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, '#9BD37E', { r: 8 })
    }
  }

  piece(ctx, x, y, v) {
    const k = this.cell
    box(ctx, x - k / 2 + 3, y - k / 2 + 3, k - 6, k - 6, PLAYER_COLOR[v], { stroke: C.ink, line: 3, r: 8 })
    box(ctx, x - k / 2 + 8, y - k / 2 + 7, k - 16, (k - 16) * 0.3, 'rgba(255,255,255,0.3)', { r: 4 })
  }

  turnText() { return 'Color a square' }
  status(pl) { return `${rules.moves({ ...this.s, turn: pl }).length} squares open to you` }
}
