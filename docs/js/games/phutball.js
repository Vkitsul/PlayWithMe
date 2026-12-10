// Phutball (rules in rules/phutball.js): place a man, or jump the ball over men; Blue scores at the top.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/phutball.js'

const { COLS, ROWS, MAN, BALL, point, index } = rules

export class Phutball extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * (ROWS + 2) }
  get hint() { return 'Place a man on any dot, or tap the ball and jump it over a line of men, taking them · Blue scores at the top' }

  setup() {
    this.cell = Math.min((this.W - 30) / (COLS - 1), (this.field.h - 250) / (ROWS + 1), 46)
    this.r = this.cell * 0.4
  }

  get reach() { return this.cell * 0.55 }

  spot(i) {
    const { x, y } = point(i)
    return { x: this.w / 2 + (x - (COLS - 1) / 2) * this.cell, y: this.midY + (y - (ROWS - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell, a = this.spot(index(0, 0)), b = this.spot(index(COLS - 1, ROWS - 1))
    box(ctx, a.x - k * 0.6, a.y - k * 0.6, b.x - a.x + k * 1.2, b.y - a.y + k * 1.2, '#E9C99A', { stroke: C.ink, line: 4, r: 10 })
    for (let x = 0; x < COLS; x++) {
      const p = this.spot(index(x, 0)), q = this.spot(index(x, ROWS - 1))
      seg(ctx, p.x, p.y, q.x, q.y, '#8A5230', 1.5)
    }
    for (let y = 0; y < ROWS; y++) {
      const p = this.spot(index(0, y)), q = this.spot(index(COLS - 1, y))
      seg(ctx, p.x, p.y, q.x, q.y, y === 0 ? C.red : y === ROWS - 1 ? C.blue : '#8A5230', y === 0 || y === ROWS - 1 ? 4 : 1.5)
    }
  }

  piece(ctx, x, y, v) {
    if (v === MAN) disc(ctx, x, y, this.r * 0.8, '#2B2838', 2)
    else if (v === BALL) {
      disc(ctx, x, y, this.r, '#FFFFFF', 3)
      disc(ctx, x, y, this.r * 0.3, PLAYER_COLOR[this.s.turn], 0)
    }
  }

  turnText() { return this.s.chain ? 'Jump again, or tap the ball to stop' : this.pick === null ? 'Place a man or tap the ball' : 'Jump' }
}
