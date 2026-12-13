// Dice Chess (rules in rules/dicechess.js), on the board of chess (games/chess.js).

import { PLAYERS } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Chess } from './chess.js'
import * as rules from '../rules/dicechess.js'

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }

export class DiceChess extends Chess {
  get hint() { return 'The die says which piece has to move · no check, no mate: take the king to win · Blue starts' }

  refresh() {
    this.kind = rules.roll(this.state)
    this.rolled = this.time
    const st = rules.status(this.state, this.kind)
    this.turn = this.state.turn
    this.moves = st.moves || []
    return st
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    this.drawBoard(ctx, '#FBF0D4', '#D98A5B')
  }

  draw(ctx) {
    super.draw(ctx)
    if (this.over) return
    const u = Math.min(1, (this.time - this.rolled) / 0.45), spin = (1 - u) * 5, all = Object.keys(GLYPH)
    const kind = u < 1 ? all[Math.floor(this.time * 16) % 6] : this.kind
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2 - 128, this.infoY - 4, pl), n = this.sp(this.W / 2 - 128, this.infoY - 38, pl)
      ctx.save()
      ctx.globalAlpha = pl === this.turn ? 1 : 0.55
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl) + spin)
      box(ctx, -23, -23, 46, 46, '#FFFDF7', { stroke: C.ink, line: 4.5, r: 11 })
      label(ctx, GLYPH[kind] + '︎', 0, 1, 33, { fill: C.ink, outline: null })
      ctx.restore()
      if (u === 1) label(ctx, rules.NAMES[this.kind], n.x, n.y, 17, { angle: this.angle(pl), fill: C.yellow })
    }
  }
}
