// Morabaraba (rules in rules/morabaraba.js): the mill board with diagonals and twelve men each.

import { Mill } from './mill.js'
import * as rules from '../rules/morabaraba.js'

export class Morabaraba extends Mill {
  get rules() { return rules }
  get hint() { return 'Twelve men each · the corners join on the diagonals too · three in a line takes one of theirs' }
}
