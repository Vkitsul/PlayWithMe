// Col (rules in rules/col.js): color a square, never next to your own color. Color the last one to win.

import { C, PLAYER_COLOR, box, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/col.js'

const { COLS, ROWS } = rules

export class Col extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get hint() { return 'Plant a square, never beside one of your own · plant the last bed to win' }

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
    // A flower bed in the player's color: four blooms nodding over dark soil.
    box(ctx, x - k / 2 + 3, y - k / 2 + 3, k - 6, k - 6, PLAYER_COLOR[v], { stroke: C.ink, line: 3, r: 8 })
    box(ctx, x - k / 2 + 7, y - k / 2 + 7, k - 14, k - 14, '#3F7F45', { r: 6 })
    for (let n = 0; n < 4; n++) {
      const fx = x + (n % 2 ? 1 : -1) * k * 0.19 + Math.sin(this.time * 1.6 + n + x) * 1.2, fy = y + (n > 1 ? 1 : -1) * k * 0.19
      for (let p = 0; p < 5; p++) disc(ctx, fx + Math.cos(p * 1.257 + n) * k * 0.09, fy + Math.sin(p * 1.257 + n) * k * 0.09, k * 0.085, v ? '#FF8A95' : '#7FC4FF', 1.2, false)
      disc(ctx, fx, fy, k * 0.06, C.yellow, 1.6, false)
    }
  }

  turnText() { return 'Plant a bed' }
  status(pl) { return `${rules.moves({ ...this.s, turn: pl }).length} squares open to you` }
}
