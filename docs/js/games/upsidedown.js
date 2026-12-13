// Upside-Down Chess: chess (games/chess.js), but each side starts on the other's home squares, so that every pawn is one step away from
// becoming a queen, if only its own pieces made room. An old joke among chess players. Blue moves first.

import { Chess } from './chess.js'
import * as rules from '../rules/chess.js'

export const START = 'RNBQKBNR/PPPPPPPP/8/8/8/8/pppppppp/rnbqkbnr w - - 0 1'

export class UpsideDown extends Chess {
  get hint() { return 'Your men start on the far side · pawns are one step from the end · checkmate wins' }

  build() {
    super.build()
    this.state = rules.fromFEN(START)
    this.refresh()
  }
}
