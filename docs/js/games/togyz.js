// Togyz Kumalak (rules in rules/togyz.js): sow from the pit itself, take even piles, claim a tuzdyk with a three.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { Oware } from './oware.js'
import * as rules from '../rules/togyz.js'

const { WIN } = rules

export class Togyz extends Oware {
  get rules() { return rules }
  get count() { return rules.PITS }
  get reach() { return this.pit * 1.7 }
  get hint() { return 'Tap a pit to sow from it · end on an even pile of theirs to take it · make a three there for a tuzdyk · 82 wins' }

  setup() {
    this.pit = Math.min((this.W - 16) / 9, 44)
    this.r = this.pit * 0.45
  }

  /** Blue's nine pits run left to right along its side, Red's back the other way: sowing goes round. */
  spot(i) {
    const k = i % 9, mine = i < 9
    return { x: this.w / 2 + ((mine ? k : 8 - k) - 4) * this.pit, y: this.midY + (mine ? 1 : -1) * this.pit * 1.55 }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const s = this.pit
    this.plank(ctx, 9 * s + 14, 6 * s)
    for (let i = 0; i < 18; i++) {
      const p = this.spot(i)
      // Long pits, as on the boards this is played on.
      box(ctx, p.x - s * 0.43, p.y - s * 1.3, s * 0.86, s * 2.6, '#6B3A1C', { stroke: C.ink, line: 3, r: s * 0.42 })
      box(ctx, p.x - s * 0.34, p.y - s * 1.14, s * 0.68, s * 2.36, '#8A5230', { r: s * 0.34 })
    }
  }

  /** The first stone goes back into the emptied pit, unless it was the only one. */
  path(from, n) { return Array.from({ length: n }, (_, k) => (from + k + (n === 1 ? 1 : 0)) % rules.PITS) }

  piece(ctx, x, y, v, i) {
    const owner = this.s.tuz.indexOf(i)
    if (owner >= 0) {
      disc(ctx, x, y, this.r * 0.8, PLAYER_COLOR[owner], 3, false)
      return label(ctx, 'T', x, y, 16, { angle: this.angle(owner) })
    }
    // Two columns of stones from the near end, and how many there are at the far one.
    const s = this.pit, up = i < 9 ? 1 : -1
    v = Math.max(0, v - this.coming(i))
    for (let k = 0; k < Math.min(v, 12); k++) this.seed(ctx, x + (k % 2 ? 1 : -1) * s * 0.17, y + up * (s * 0.98 - Math.floor(k / 2) * s * 0.3), s * 0.16, k + i)
    if (v) label(ctx, String(v), x, y - up * s * 0.96, v > 99 ? 12 : 16, { angle: this.angle(i < 9 ? 0 : 1) })
  }

  played(m, pl, before) {
    super.played(m, pl, before)
    if (this.s.tuz[pl] !== before.tuz[pl]) this.pop('Tuzdyk!', { players: [0, 1], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
  }

  turnText() { return 'Sow a pit' }
  status(pl) { return `Stones: you ${this.s.store[pl]} · them ${this.s.store[1 - pl]} · ${WIN} wins` }
}
