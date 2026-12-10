// Fox & Geese (rules in rules/foxgeese.js): the starting player is the fox, the other leads thirteen geese.

import { C, PLAYER_COLOR, blob, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/foxgeese.js'

const { N, onBoard, MEALS } = rules

export class FoxGeese extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Fox: jump geese, take four · geese: step forward or sideways and trap the fox' }

  setup() {
    this.cell = Math.min((this.W - 40) / N, (this.field.h - 270) / N, 62)
    this.r = this.cell * 0.36
  }

  /** Geese start on the side of the player who leads them. */
  spot(i) {
    const flip = this.s.fox === 1 ? -1 : 1
    return { x: this.w / 2 + ((i % N) - 3) * this.cell, y: this.midY + (Math.floor(i / N) - 3) * this.cell * flip }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell
    box(ctx, this.w / 2 - 3.5 * k, this.midY - 1.5 * k, 7 * k, 3 * k, '#E9D3A6', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, this.w / 2 - 1.5 * k, this.midY - 3.5 * k, 3 * k, 7 * k, '#E9D3A6', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, this.w / 2 - 3.5 * k + 3, this.midY - 1.5 * k + 3, 7 * k - 6, 3 * k - 6, '#E9D3A6', { r: 12 })
    for (let i = 0; i < N * N; i++) {
      if (!onBoard(i)) continue
      const p = this.spot(i)
      for (const j of [i + 1, i + N]) if (onBoard(j) && (j !== i + 1 || j % N)) {
        const q = this.spot(j)
        seg(ctx, p.x, p.y, q.x, q.y, '#A8632F', 4)
      }
    }
    for (let i = 0; i < N * N; i++) if (onBoard(i)) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, 5, '#A8632F', 0)
    }
  }

  piece(ctx, x, y, v, i) {
    if (v !== this.s.fox) return super.piece(ctx, x, y, v, i)
    // The fox: a bigger orange blob with ears, ringed in its player's color.
    disc(ctx, x, y, this.r * 1.25, PLAYER_COLOR[v], 0)
    for (const dx of [-1, 1]) disc(ctx, x + dx * this.r * 0.6, y - this.r * 0.85, this.r * 0.35, '#FF8F3A', 2.5)
    blob(ctx, x, y, this.r * 1.05, '#FF8F3A', { angle: this.angle(v), mood: 'happy' })
  }

  played(m) {
    if (m.over === undefined) return
    const p = this.spot(m.over)
    this.puff(p.x, p.y, C.white, 14, 8)
  }

  status(pl) { return pl === this.s.fox ? `Fox · ${this.s.eaten} of ${MEALS} geese taken` : 'Geese · never step back' }
}
