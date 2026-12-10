// Crosslinks (rules in rules/crosslinks.js): lay planks between your posts; Blue joins bottom to top, Red side to side.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/crosslinks.js'

const { SIZE, CELLS, ends } = rules

export class Crosslinks extends TurnBoard {
  get rules() { return rules }
  get count() { return CELLS.length }
  get slides() { return false }
  get hint() { return 'Tap between two of your posts to lay a plank · Blue joins bottom to top, Red left to right' }

  setup() {
    this.g = Math.min((this.W - 30) / (SIZE - 1), (this.field.h - 300) / (SIZE - 1), 44)
    this.r = this.g * 0.45
  }

  /** Lattice row 0 is Blue's edge (bottom of the screen). */
  at([r, c]) { return { x: this.w / 2 + (c - (SIZE - 1) / 2) * this.g, y: this.midY + ((SIZE - 1) / 2 - r) * this.g } }
  spot(i) { return this.at(CELLS[i]) }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    const g = this.g, a = this.at([SIZE - 1, 0])
    box(ctx, a.x - g * 0.6, a.y - g * 0.6, (SIZE - 1 + 1.2) * g, (SIZE - 1 + 1.2) * g, '#E9D3A6', { stroke: C.ink, line: 5, r: 16 })
    // Each side's target edges, tinted in its color.
    box(ctx, a.x, a.y - g * 0.5, (SIZE - 1) * g, g * 0.3, PLAYER_COLOR[0], { r: 5 })
    box(ctx, a.x, a.y + (SIZE - 1) * g + g * 0.2, (SIZE - 1) * g, g * 0.3, PLAYER_COLOR[0], { r: 5 })
    box(ctx, a.x - g * 0.5, a.y, g * 0.3, (SIZE - 1) * g, PLAYER_COLOR[1], { r: 5 })
    box(ctx, a.x + (SIZE - 1) * g + g * 0.2, a.y, g * 0.3, (SIZE - 1) * g, PLAYER_COLOR[1], { r: 5 })
  }

  piece() {}

  draw(ctx) {
    CELLS.forEach((cell, i) => {
      const pl = this.s.board[i]
      if (pl < 0) return
      const [p, q] = ends(cell, pl).map(e => this.at(e))
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 11)
      seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 6)
    })
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const pl = r % 2 === 0 && c % 2 === 1 ? 0 : r % 2 === 1 && c % 2 === 0 ? 1 : -1
      if (pl < 0) continue
      const p = this.at([r, c])
      disc(ctx, p.x, p.y, this.g * 0.2, PLAYER_COLOR[pl], 3)
    }
    super.draw(ctx)
  }

  turnText() { return 'Lay a plank' }
  status(pl) { return pl ? 'Join left to right' : 'Join bottom to top' }
}
