// Three Checks: ordinary chess (games/chess.js), but giving check for the third time also wins.

import { C } from '../draw.js'
import { Chess } from './chess.js'

export const CHECKS = 3

export class ThreeChecks extends Chess {
  get hint() { return 'Chess, but your third check wins · checkmate still wins too' }

  build() {
    super.build()
    this.checks = [0, 0]
  }

  play(m) {
    const mover = this.turn
    super.play(m)
    if (this.over || !this.check) return
    const n = ++this.checks[mover]
    if (n < CHECKS) return this.pop(`Check ${n} of ${CHECKS}!`, { players: [0, 1], size: 34, color: C.yellow, hold: 0.3 })
    this.pop('Third check!', { size: 44, color: C.yellow, hold: 1 })
    this.finish(mover)
  }
}
