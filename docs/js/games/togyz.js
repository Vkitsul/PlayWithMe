// Togyz Kumalak (rules in rules/togyz.js): sow from the pit itself, take even piles, claim a tuzdyk with a three.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/togyz.js'

const { WIN } = rules

export class Togyz extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.PITS }
  get slides() { return false }
  get reach() { return this.r * 1.3 }
  get hint() { return 'Tap a pit to sow from it · end on an even pile of theirs to take it · make a three there for a tuzdyk · 82 wins' }

  setup() {
    this.pit = Math.min((this.W - 16) / 9, 44)
    this.r = this.pit * 0.45
  }

  /** Blue's nine pits run left to right along its side, Red's back the other way: sowing goes round. */
  spot(i) {
    const k = i % 9, mine = i < 9
    return { x: this.w / 2 + ((mine ? k : 8 - k) - 4) * this.pit, y: this.midY + (mine ? 1 : -1) * this.pit * 0.9 }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const s = this.pit
    box(ctx, this.w / 2 - 4.5 * s - 12, this.midY - 1.6 * s, 9 * s + 24, 3.2 * s, '#A8632F', { stroke: C.ink, line: 5, r: 24 })
    for (let i = 0; i < 18; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r, '#7A4523', 2.5, false)
    }
  }

  piece(ctx, x, y, v, i) {
    const owner = this.s.tuz.indexOf(i)
    if (owner >= 0) {
      disc(ctx, x, y, this.r * 0.8, PLAYER_COLOR[owner], 3, false)
      return label(ctx, 'T', x, y, 16, { angle: this.angle(owner) })
    }
    if (v) label(ctx, String(v), x, y, v > 99 ? 13 : 17, { angle: this.angle(i < 9 ? 0 : 1) })
  }

  played(m, pl, before) {
    const got = this.s.store[pl] - before.store[pl]
    if (this.s.tuz[pl] !== before.tuz[pl]) this.pop('Tuzdyk!', { players: [0, 1], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
    else if (got) this.pop(`+${got}`, { players: [0, 1], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  turnText() { return 'Sow a pit' }
  status(pl) { return `Stones: you ${this.s.store[pl]} · them ${this.s.store[1 - pl]} · ${WIN} wins` }
}
