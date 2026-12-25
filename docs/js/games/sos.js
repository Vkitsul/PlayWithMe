// SOS (rules in rules/sos.js). Choose S or O on your side, then tap a square. Finish an S-O-S and you write again.

import { PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/sos.js'

export class Sos extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.N ** 2 }
  get slides() { return false }
  get hint() { return 'Pick S or O, then tap a square · spell S-O-S in a row to score and write again' }

  setup() {
    // Room for the letter buttons between the sheet and the status line.
    this.cell = Math.min(64, (this.H - 172) / 2.5)
    this.r = this.cell / 3
    this.letter = ['S', 'S']
  }

  spot(i) { return { x: this.w / 2 + ((i % rules.N) - 2) * this.cell, y: this.midY + (Math.floor(i / rules.N) - 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const s = this.cell * rules.N
    box(ctx, this.w / 2 - s / 2 - 8, this.midY - s / 2 - 8, s + 16, s + 16, '#FFFDF3', { stroke: C.ink, line: 5, r: 12 })
    for (let k = 1; k < rules.N; k++) {
      const d = k * this.cell - s / 2
      seg(ctx, this.w / 2 + d, this.midY - s / 2 + 4, this.w / 2 + d, this.midY + s / 2 - 4, '#A9C6E8', 3)
      seg(ctx, this.w / 2 - s / 2 + 4, this.midY + d, this.w / 2 + s / 2 - 4, this.midY + d, '#A9C6E8', 3)
    }
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - 126) < 28) {
      this.letter[pl] = l.x < this.W / 2 ? 'S' : 'O'
      return sfx('tick')
    }
    super.touchDown(id, x, y, pl)
  }

  go(m) { super.go({ ...m, letter: this.letter[this.s.turn] }) }

  played(m, pl, before) {
    const n = this.s.score[pl] - before.score[pl]
    if (!n) return
    sfx('cheer')
    if (this.rules.winner(this.s) === null) this.pop(n > 1 ? `SOS × ${n}!` : 'SOS!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  /** Each letter is readable from the side of the player whose turn it is. */
  piece(ctx, x, y, v) { label(ctx, v.letter, x, y, 38, { angle: this.angle(this.s.turn), fill: PLAYER_COLOR[v.pl] }) }

  turnText() { return `Write ${this.letter[this.s.turn]} in a square` }
  status(pl) { return `You ${this.s.score[pl]} · them ${this.s.score[1 - pl]}` }

  draw(ctx) {
    super.draw(ctx)
    for (const { at, pl } of this.s.lines) {
      const p = this.spot(at[0]), q = this.spot(at[2])
      ctx.globalAlpha = 0.45
      seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 7)
      ctx.globalAlpha = 1
    }
    for (const pl of PLAYERS) for (const [k, x] of [['S', -50], ['O', 50]]) {
      const p = this.sp(this.W / 2 + x, 126, pl), on = this.letter[pl] === k
      ctx.globalAlpha = pl === this.s.turn ? 1 : 0.45
      box(ctx, p.x - 40, p.y - 24, 80, 48, on ? C.yellow : C.white, { stroke: C.ink, line: on ? 6 : 4, r: 14 })
      label(ctx, k, p.x, p.y, 28, { angle: this.angle(pl) })
      ctx.globalAlpha = 1
    }
  }
}
