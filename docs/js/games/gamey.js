// The Game of Y (rules in rules/gamey.js): join all three sides of the triangle with one group.

import { C, PLAYER_COLOR, circle, blob } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/gamey.js'

const { N, CELLS } = rules

export class GameOfY extends TurnBoard {
  get rules() { return rules }
  get count() { return CELLS.length }
  get hint() { return 'Place a stone · join all three sides with one group · corners count for both their sides' }

  setup() {
    this.g = Math.min((this.field.h - 260) / N, (this.W - 30) / (N * 0.87), 58)
    this.r = this.g * 0.42
  }

  /** The apex points left, so both players read the triangle the same way. */
  spot(i) {
    const [r, c] = CELLS[i], g = this.g
    return { x: this.w / 2 + (r - (N - 1) / 2) * g * 0.87, y: this.midY + (c - r / 2) * g }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    // The three sides, each a colored rim, behind the holes.
    for (let i = 0; i < CELLS.length; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.g * 0.56)
      ctx.fillStyle = '#E9D3A6'
      ctx.fill()
    }
    for (let i = 0; i < CELLS.length; i++) {
      const p = this.spot(i), [r, c] = CELLS[i], edge = c === 0 || c === r || r === N - 1
      circle(ctx, p.x, p.y, this.r * 0.55)
      ctx.fillStyle = edge ? '#C98B4F' : '#D9BE8C'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(36,33,59,0.4)'
      ctx.stroke()
    }
  }

  piece(ctx, x, y, v, i) {
    const won = this.over ? rules.chain(this.s, v) : null
    if (won?.includes(i)) {
      circle(ctx, x, y, this.r * 1.25)
      ctx.fillStyle = 'rgba(255,201,61,0.6)'
      ctx.fill()
    }
    blob(ctx, x, y, this.r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
  }

  turnText() { return 'Place a stone' }
  status() { return 'Join all three sides' }
}
