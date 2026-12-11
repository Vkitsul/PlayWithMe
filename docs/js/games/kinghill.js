// King of the Hill: ordinary chess (games/chess.js), but a king that reaches one of the four middle squares wins.

import { C } from '../draw.js'
import { Chess } from './chess.js'

export const HILL = [27, 28, 35, 36]

/** Whether `color`'s king stands on the hill. */
export const onHill = (board, color) => HILL.includes(board.indexOf(color ? 'k' : 'K'))

export class KingHill extends Chess {
  get hint() { return 'Chess, but walk your king onto one of the four gold squares to win · checkmate still wins too' }

  drawStatic(ctx) {
    super.drawStatic(ctx)
    for (const i of HILL) {
      const c = this.center(i)
      ctx.fillStyle = 'rgba(255,201,61,0.55)'
      ctx.fillRect(c.x - this.cell / 2, c.y - this.cell / 2, this.cell, this.cell)
    }
  }

  play(m) {
    const mover = this.turn
    super.play(m)
    if (this.over || !onHill(this.state.board, mover)) return
    this.pop('King of the hill!', { size: 40, color: C.yellow, hold: 1 })
    this.finish(mover)
  }
}
