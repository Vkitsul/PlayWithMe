// Yote (rules in rules/yote.js): place, step or jump to capture; every capture takes one more piece of your choice.

import { C, PLAYER_COLOR, box, circle, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/yote.js'

const { ROWS, COLS } = rules

export class Yote extends TurnBoard {
  get rules() { return rules }
  get count() { return ROWS * COLS }
  get hint() { return 'Place a piece or step one square · jump an enemy to take it, then take one more' }

  setup() {
    this.cell = Math.min((this.W - 24) / COLS, (this.field.h - 270) / ROWS, 64)
    this.r = this.cell * 0.38
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    const k = this.cell, a = this.spot((ROWS - 1) * COLS)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, COLS * k + 16, ROWS * k + 16, '#C98B4F', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < ROWS * COLS; i++) {
      const p = this.spot(i)
      // Holes scooped in the sand: dark at the back, a lit rim in front.
      disc(ctx, p.x, p.y, k * 0.41, '#8A5230', 2.5, false)
      disc(ctx, p.x, p.y + 4, k * 0.33, '#B47A44', 0, false)
    }
  }

  draw(ctx) {
    super.draw(ctx)
    if (this.s.take && !this.over && this.live) for (const m of rules.moves(this.s)) {
      const p = this.spot(m.to)
      circle(ctx, p.x, p.y, this.r + 5 + Math.sin(this.time * 8) * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = PLAYER_COLOR[this.s.turn]
      ctx.stroke()
    }
  }

  turnText() { return this.s.take ? 'Take any of their pieces' : this.s.hand[this.s.turn] ? 'Place or move' : super.turnText() }
  status(pl) { return `${this.s.hand[pl]} in hand · ${rules.pieces(this.s, pl)} left` }
}
