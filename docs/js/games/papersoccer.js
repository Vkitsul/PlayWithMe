// Paper Soccer (rules in rules/papersoccer.js): draw the ball dot to dot; land on a used dot to go again.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/papersoccer.js'

const { COLS, ROWS, ROWS_ALL, POSTS, point, index } = rules

export class PaperSoccer extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS_ALL }
  get slides() { return false }
  get hint() { return 'Tap a dot next to the ball to draw a line · land on a dot with a line and go again · Blue attacks the top' }

  setup() {
    this.cell = Math.min((this.W - 30) / (COLS - 1), (this.field.h - 250) / (ROWS + 1), 46)
    this.r = this.cell * 0.32
  }

  get reach() { return this.cell * 0.55 }

  /** Row -1 (Red's goal, which Blue attacks) is drawn at the top. */
  spot(i) {
    const { x, y } = point(i)
    return { x: this.w / 2 + (x - (COLS - 1) / 2) * this.cell, y: this.midY + (y - (ROWS - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, a = this.spot(index(0, 0)), b = this.spot(index(COLS - 1, ROWS - 1))
    box(ctx, a.x - k * 0.5, a.y - k * 1.5, b.x - a.x + k, b.y - a.y + k * 3, '#FFFDF7', { stroke: C.ink, line: 4, r: 10 })
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const p = this.spot(index(x, y))
      disc(ctx, p.x, p.y, 2.2, '#B9C6E0', 0)
    }
    // The field's edge and both goals.
    const corner = (x, y) => this.spot(index(x, y))
    const line = (p, q, color, w = 4) => seg(ctx, p.x, p.y, q.x, q.y, color, w)
    line(corner(0, 0), corner(0, ROWS - 1), C.ink)
    line(corner(COLS - 1, 0), corner(COLS - 1, ROWS - 1), C.ink)
    for (const [y, out, pl] of [[0, -1, 1], [ROWS - 1, ROWS, 0]]) {
      line(corner(0, y), corner(POSTS[0], y), C.ink)
      line(corner(POSTS[1], y), corner(COLS - 1, y), C.ink)
      line(corner(POSTS[0], y), corner(POSTS[0], out), PLAYER_COLOR[pl], 5)
      line(corner(POSTS[1], y), corner(POSTS[1], out), PLAYER_COLOR[pl], 5)
      line(corner(POSTS[0], out), corner(POSTS[1], out), PLAYER_COLOR[pl], 5)
    }
  }

  piece() {}

  draw(ctx) {
    const t = this.s.trail
    for (let k = 1; k < t.length; k++) {
      const a = this.spot(t[k - 1]), b = this.spot(t[k])
      seg(ctx, a.x, a.y, b.x, b.y, k === t.length - 1 ? C.ink : '#5B6B8C', 3)
    }
    const b = this.spot(this.s.ball)
    disc(ctx, b.x, b.y, this.r, '#FFFFFF', 3)
    disc(ctx, b.x, b.y, this.r * 0.35, C.ink, 0)
    super.draw(ctx)
  }

  turnText() { return 'Draw a line' }
}
