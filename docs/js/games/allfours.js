// All Fours (rules in rules/allfours.js), on the scene of Écarté (games/ecarte.js).

import { PLAYERS } from '../engine.js'
import { C } from '../draw.js'
import { Ecarte } from './ecarte.js'
import * as rules from '../rules/allfours.js'

export class AllFours extends Ecarte {
  get rules() { return rules }
  get hint() { return 'Follow suit or trump · a point each for the highest and lowest trump, for taking its jack, and for the most in tricks · first to 7' }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  news({ got }) {
    for (const pl of PLAYERS) {
      const mine = got.filter(g => g[1] === pl).map(g => g[0])
      if (mine.length) this.pop(`${mine.join(', ')} +${mine.length}`, { players: [pl], size: 28, color: C.yellow, hold: 0.9 })
    }
  }

  status(pl) {
    const s = this.s
    return `In tricks ${rules.sum(s.won[pl])} – ${rules.sum(s.won[1 - pl])} · points ${s.points[pl]} – ${s.points[1 - pl]} · first to ${rules.GOAL}`
  }
}
