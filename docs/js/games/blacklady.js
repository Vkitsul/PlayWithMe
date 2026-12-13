// Black Lady (rules in rules/blacklady.js), on the scene of Écarté (games/ecarte.js).

import { label } from '../draw.js'
import { Ecarte } from './ecarte.js'
import * as rules from '../rules/blacklady.js'

export class BlackLady extends Ecarte {
  get rules() { return rules }
  get hint() { return `Follow suit · every heart costs a point, the queen of spades seven · no trumps · whoever gets ${rules.LIMIT} points loses` }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * 43, y: 96 } }

  news({ best, got }) { this.pop(got > 6 ? `The lady! +${got}` : `+${got}`, { players: [best], size: 32, color: '#FF8A7A', hold: 0.5 }) }

  status(pl) {
    const { points } = this.s
    return `Points ${points[pl]} – ${points[1 - pl]} · ${rules.LIMIT} loses`
  }

  drawDeck(ctx, a) { label(ctx, 'No trumps', this.w / 2 + 138, this.midY, 16, { angle: a }) }
}
