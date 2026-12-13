// Pawn War: chess (games/chess.js) with only the kings and the pawns. The first pawn to reach the far row wins at once, and so
// does checkmate. An old way to learn what pawns can do.

import { C } from '../draw.js'
import { Chess } from './chess.js'
import * as rules from '../rules/chess.js'

export const START = '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1'

export class PawnWar extends Chess {
  get hint() { return 'Only kings and pawns · the first pawn to the far row wins' }

  build() {
    super.build()
    this.state = rules.fromFEN(START)
    this.refresh()
  }

  commit(chosen) { this.play(chosen[0]) }

  play(m) {
    const mover = this.turn
    super.play(m)
    if (this.over || !m.promo) return
    this.pop('Made it!', { size: 44, color: C.yellow, hold: 1 })
    this.finish(mover)
  }
}
