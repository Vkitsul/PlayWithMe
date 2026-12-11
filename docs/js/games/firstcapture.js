// First Capture (Atari Go): ordinary go on the board of games/go.js, but the first stone taken ends the game.
// If both players pass before anyone is taken, the board is counted as in go.

import { PLAYER_COLOR, C } from '../draw.js'
import { Go } from './go.js'

export class FirstCapture extends Go {
  get hint() { return 'Place stones in turn · take even one stone to win · slide to aim, lift to place' }

  touchUp(id) {
    const pl = this.state.turn, before = this.state.taken[pl]
    super.touchUp(id)
    if (this.over || this.state.taken[pl] === before) return
    const p = this.sp(this.W / 2, this.H * 0.3, pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
    this.finish(pl)
  }
}
