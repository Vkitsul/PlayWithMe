// All Fives (rules in rules/allfives.js), on the table of Dominoes (games/dominoes.js).

import { PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Dominoes } from './dominoes.js'
import * as dominoes from '../rules/dominoes.js'
import * as rules from '../rules/allfives.js'

export class AllFives extends Dominoes {
  get hint() { return `Make the open ends add up to 5, 10, 15 or 20 and score as many · doubles count twice · first to ${rules.GOAL}` }

  build() {
    super.build()
    this.sum = [0, 0]
  }

  gain(pl, n, why = '') {
    if (!n) return
    this.sum[pl] += n
    sfx('cheer')
    this.pop(`${why}+${n}`, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.5 })
  }

  put(k, end) {
    const pl = this.s.turn
    super.put(k, end)
    this.gain(pl, rules.score(this.s))
  }

  think() {
    const s = this.s
    if (this.over) return
    const w = this.sum.findIndex(n => n >= rules.GOAL)
    if (w >= 0) return this.finish(w)
    if (!s.over) return super.think()
    this.busy = Infinity
    if (s.won !== null) this.gain(s.won, rules.rest(s), s.hands[s.won].length ? 'Blocked! ' : 'Out! ')
    this.after(2.2, () => {
      const best = this.sum.findIndex(n => n >= rules.GOAL)
      if (best >= 0) return this.finish(best)
      this.s = dominoes.deal()
      this.pos.clear()
      this.busy = 0
      this.lay()
      this.think()
    })
  }

  draw(ctx) {
    super.draw(ctx)
    for (const pl of PLAYERS) for (const [x, who] of [[44, pl], [this.W - 44, 1 - pl]]) {
      const p = this.sp(x, 150, pl), q = this.sp(x, 171, pl)
      label(ctx, `${this.sum[who]}`, p.x, p.y, 25, { angle: this.angle(pl), fill: PLAYER_COLOR[who], outline: C.white })
      label(ctx, who === pl ? 'you' : 'them', q.x, q.y, 12, { angle: this.angle(pl) })
    }
    const s = this.s
    if (s.line.length) for (const pl of PLAYERS) { const p = this.sp(this.W / 2, 176, pl); label(ctx, `Open ends: ${rules.open(s)}`, p.x, p.y, 14, { angle: this.angle(pl), alpha: 0.85 }) }
  }
}
