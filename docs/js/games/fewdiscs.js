// Few Discs: the rules of Reversi (games/reversi.js) with the aim turned round. You still have to flip when you can, but now the
// fewest discs at the end win.

import { Reversi } from './reversi.js'

export class FewDiscs extends Reversi {
  get hint() { return 'Reversi the wrong way round · you must flip when you can · fewest discs wins' }
  finish(winner) { super.finish(winner === null ? null : 1 - winner) }
}
