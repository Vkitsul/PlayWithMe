// Giveaway Checkers: the Italian checkers of games/checkers.js played backwards. Capturing is still compulsory, so
// you can force the other side to take; whoever runs out of pieces or moves first wins.

import { Checkers } from './checkers.js'

export class Giveaway extends Checkers {
  get hint() { return 'Lose all your pieces to win · capturing is still compulsory · men cannot take kings' }

  /** Same rules, opposite result: the player left without a move is the winner. */
  refresh() {
    const st = super.refresh()
    return st.winner === undefined ? st : { ...st, winner: 1 - st.winner }
  }
}
