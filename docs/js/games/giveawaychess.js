// Giveaway Chess (rules in rules/giveawaychess.js), on the board of chess (games/chess.js).

import { Chess } from './chess.js'
import { fromFEN } from '../rules/chess.js'
import * as rules from '../rules/giveawaychess.js'

export class GiveawayChess extends Chess {
  get hint() { return 'Lose all your pieces to win · if you can take, you must · no check, the king is like the others' }

  build() {
    super.build()
    this.state = fromFEN(rules.START)
    this.refresh()
  }

  refresh() {
    const st = rules.status(this.state)
    this.turn = this.state.turn
    this.moves = st.moves || []
    return st
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    this.drawBoard(ctx, '#FBE3EA', '#C9849B')
  }
}
