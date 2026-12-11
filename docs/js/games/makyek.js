// Mak-yek (rules in rules/makyek.js). The scene is Hasami Shogi's (games/hasami.js) on an 8 by 8 board.

import { HasamiShogi } from './hasami.js'
import * as rules from '../rules/makyek.js'

export class MakYek extends HasamiShogi {
  get rules() { return rules }
  get hint() { return 'Slide like a rook · sandwich one of theirs, or slip between two of them to take both' }
}
