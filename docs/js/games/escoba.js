// Escoba (rules in rules/escoba.js): everything as in Scopa (games/scopa.js), but the cards have to make fifteen.

import { Scopa } from './scopa.js'
import * as rules from '../rules/escoba.js'

export class Escoba extends Scopa {
  get rules() { return rules }
  get hint() { return 'Your card and the table cards it takes make fifteen together · clear the table for an escoba · first to 11' }
  get sweep() { return ['escoba', 'escobas'] }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}
