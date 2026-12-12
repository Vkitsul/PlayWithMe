// Shatranj (rules in rules/shatranj.js): the old chess, on the board of games/chess.js.

import { Chess } from './chess.js'
import * as rules from '../rules/shatranj.js'

export class Shatranj extends Chess {
  get hint() { return 'The old chess: the elephant leaps two squares slantwise, the minister steps one · a king left alone has lost' }

  build() {
    super.build()
    this.state = rules.initial()
    this.refresh()
  }

  refresh() {
    // Called once by Chess.build with the modern start, before there is an old one.
    const st = this.state.old ? rules.status(this.state) : {}
    this.turn = this.state.turn
    this.moves = st.moves || []
    this.check = !!st.check
    return st
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    this.drawBoard(ctx, '#F6E3B8', '#E0A35A')
  }
}
