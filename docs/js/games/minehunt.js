// Mine Hunt (rules in rules/minehunt.js): open squares on a shared minefield. A mine is yours and you go again;
// a safe square shows how many mines touch it. First to ten mines.

import { PLAYERS, sfx, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/minehunt.js'

const { COLS, ROWS, HIDDEN, CLAIMED, NUM, GOAL } = rules
const INK = ['', '#2E7DD7', '#3C9A40', '#E0364F', '#6A3DB8', '#A8632F', '#2FA4A0', '#24213B', '#24213B']

export class MineHunt extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get slides() { return false }
  get reach() { return this.cell * 0.72 }
  get hint() { return 'Open squares · a mine is yours and you go again · numbers count the mines touching a square · first to ten mines' }

  setup() {
    this.cell = Math.min((this.W - 24) / COLS, (this.field.h - 250) / ROWS, 46)
    this.r = this.cell * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell, a = this.spot((ROWS - 1) * COLS)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, COLS * k + 16, ROWS * k + 16, '#7A5A3A', { stroke: C.ink, line: 5, r: 14 })
  }

  piece(ctx, x, y, v) {
    const k = this.cell
    if (v === HIDDEN) {
      box(ctx, x - k / 2 + 2, y - k / 2 + 2, k - 4, k - 4, '#4FA34A', { r: 7 })
      return box(ctx, x - k / 2 + 2, y - k / 2 + 2, k - 4, k - 8, '#7DCB5C', { stroke: 'rgba(36,33,59,0.35)', line: 2, r: 7 })
    }
    box(ctx, x - k / 2 + 2, y - k / 2 + 2, k - 4, k - 4, '#F2D9AE', { r: 7 })
    if (v === CLAIMED || v === CLAIMED + 1) {
      // A dug-up mine with its finder's flag.
      box(ctx, x - k * 0.2, y - k * 0.05, k * 0.4, k * 0.3, '#3B3950', { r: k * 0.15 })
      seg(ctx, x, y + k * 0.05, x, y - k * 0.32, C.ink, 3)
      box(ctx, x, y - k * 0.34, k * 0.26, k * 0.17, PLAYER_COLOR[v - CLAIMED], { stroke: C.ink, line: 2, r: 2 })
    } else if (v > NUM) label(ctx, String(v - NUM), x, y, k * 0.55, { fill: INK[v - NUM], outline: null, angle: this.angle(this.s.turn) })
  }

  played(m, pl) {
    const p = this.spot(m.to)
    if (this.s.board[m.to] === CLAIMED + pl) {
      sfx('pop')
      buzz(20)
      this.puff(p.x, p.y, PLAYER_COLOR[pl], 14, 8)
      this.pop('Mine! Go again', { players: PLAYERS, size: 28, color: PLAYER_COLOR[pl], hold: 0.3 })
    } else this.puff(p.x, p.y, '#C9A46A', 10, 5)
  }

  turnText() { return 'Open a square' }
  status(pl) { return `${this.s.score[pl]} of ${GOAL} mines · them ${this.s.score[1 - pl]}` }
}
