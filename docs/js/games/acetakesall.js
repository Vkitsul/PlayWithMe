// Ace Takes All (rules in rules/acetakesall.js): Scopa (games/scopa.js) with aces that sweep the table.

import { Scopa } from './scopa.js'
import * as rules from '../rules/acetakesall.js'

export class AceTakesAll extends Scopa {
  get rules() { return rules }
  get hint() { return 'As in Scopa, take the same value or cards that add up to it, but an ace takes the whole table · first to 11' }
  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }
}
