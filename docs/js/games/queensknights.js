// Queens and Knights: chess (games/chess.js) with two queens on one side and seven knights on the other, pawns and kings as usual.
// An old puzzle of which is worth more. Who gets the queens is drawn by lot; Blue moves first.

import { Chess } from './chess.js'
import * as rules from '../rules/chess.js'

export const STARTS = ['nnnnknnn/pppppppp/8/8/8/8/PPPPPPPP/2Q1KQ2 w - - 0 1', '2q1kq2/pppppppp/8/8/8/8/PPPPPPPP/NNNNKNNN w - - 0 1']

export class QueensKnights extends Chess {
  get hint() { return 'Two queens against seven knights · everything else is chess · checkmate wins' }

  build() {
    super.build()
    this.state = rules.fromFEN(STARTS[Math.random() < 0.5 ? 0 : 1])
    this.refresh()
  }
}
