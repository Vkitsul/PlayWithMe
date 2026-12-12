// Double Up (rules in rules/doubleup.js): the pile of Square Take (games/squaretake.js), with another limit.

import { SquareTake } from './squaretake.js'
import * as rules from '../rules/doubleup.js'

export class DoubleUp extends SquareTake {
  get hint() { return 'Take up to twice as many as were just taken, six at most · whoever takes the last one wins · first to three' }
  get rules() { return rules }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
  tag(k) { return `−${k + 1}` }
  ask() { return `Take up to ${rules.times(this.s)}` }
}
