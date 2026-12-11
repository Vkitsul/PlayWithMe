// Oware (rules in rules/oware.js): sow your seeds round the board; make 2 or 3 on their side to take them.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/oware.js'

const { WIN } = rules

export class Oware extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.PITS }
  get slides() { return false }
  get reach() { return this.r * 1.3 }
  get hint() { return 'Tap one of your pits to sow its seeds round the board · end on 2 or 3 in their pit to take them · 25 wins' }

  setup() {
    this.pit = Math.min((this.W - 20) / 6, 64)
    this.r = this.pit * 0.44
  }

  /** Each player's six pits run left to right along their own side; sowing goes round anticlockwise. */
  spot(i) {
    const k = i % 6, mine = i < 6
    return { x: this.w / 2 + ((mine ? k : 5 - k) - 2.5) * this.pit, y: this.midY + (mine ? 1 : -1) * this.pit * 0.62 }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const s = this.pit
    box(ctx, this.w / 2 - 3 * s - 14, this.midY - 1.3 * s, 6 * s + 28, 2.6 * s, '#A8632F', { stroke: C.ink, line: 5, r: 30 })
    for (let i = 0; i < 12; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r, '#7A4523', 3, false)
    }
  }

  piece(ctx, x, y, v, i) {
    // A few seeds to show the heap, and the count.
    for (let k = 0; k < Math.min(v, 8); k++) {
      const a = k * 2.4 + i, d = k ? this.r * 0.45 : 0
      disc(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 6, '#F2D9AE', 1.5, false)
    }
    if (v) label(ctx, String(v), x, y, 20, { angle: this.angle(i < 6 ? 0 : 1) })
  }

  played(m, pl, before) {
    const got = this.s.store[pl] - before.store[pl]
    if (got) this.pop(`+${got}`, { players: [0, 1], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  turnText() { return 'Sow a pit' }
  status(pl) { return `Taken: you ${this.s.store[pl]} · them ${this.s.store[1 - pl]} · ${WIN} wins` }
}
