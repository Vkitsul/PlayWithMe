// Racing Kings (rules in rules/racingkings.js): race your king to the far row; no checks allowed.

import { buzz } from '../engine.js'
import { C } from '../draw.js'
import { Chess } from './chess.js'
import * as chess from '../rules/chess.js'
import * as rules from '../rules/racingkings.js'

export class RacingKings extends Chess {
  get hint() { return 'Race your king to the top row · no move may give check · if Blue gets there first, Red has one move to tie' }

  build() {
    super.build()
    this.state = rules.initial()
    this.refresh()
  }

  refresh() {
    const st = rules.status(this.state)
    this.turn = this.state.turn
    this.moves = st.moves || []
    this.check = false
    return st
  }

  play(m) {
    const mover = this.turn
    this.state = chess.play(this.state, m)
    if (this.state.captured) this.taken[mover].push(this.state.captured)
    this.last = m
    this.anim = { to: m.to, path: [m.from, m.to], t0: this.time }
    buzz(this.state.captured ? 25 : 10)
    const st = this.refresh()
    if (st.winner !== undefined) {
      this.pop('King home!', { size: 44, color: C.yellow, hold: 1 })
      this.finish(st.winner)
    } else if (st.draw) {
      this.pop(st.draw, { size: 34, hold: 1 })
      this.finish(null)
    } else if (st.last) this.pop('Last chance!', { players: [1], size: 36, color: C.yellow })
  }
}
