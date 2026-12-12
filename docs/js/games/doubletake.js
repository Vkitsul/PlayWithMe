// Double Take (rules in rules/doubletake.js): what you take decides what they may take. Scene from Square Take.

import { SquareTake } from './squaretake.js'
import * as twice from '../rules/doubletake.js'

export class DoubleTake extends SquareTake {
  get hint() { return 'Take at most twice what they just took, never more than six · the last one wins · first to three' }
  get rules() { return twice }
  tag(k) { return `−${k + 1}` }
  ask() { return `Take up to ${twice.times(this.s)}` }
  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }
}
