// Truc (rules in rules/truc.js), on the scene of Écarté (games/ecarte.js).

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Ecarte } from './ecarte.js'
import * as rules from '../rules/truc.js'

export class Truc extends Ecarte {
  get rules() { return rules }
  get hint() { return '7 8 A K Q J 10 9, suits do not matter · two tricks of three · raise the stake, with or without good cards · first to 12' }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }
  king() {}
  handAt(k, n) { return { x: this.W / 2 + (k - (n - 1) / 2) * 66, y: 96 } }

  /** The buttons of the player to move: [text, place, what it does]. */
  get options() {
    const s = this.s
    if (!this.live || this.hold || this.over) return []
    if (s.asked) return [['Give up', { x: this.W / 2 - 80, y: 178 }, () => rules.answer(s, false)], [`Play for ${s.stake * 2}`, { x: this.W / 2 + 80, y: 178 }, () => rules.answer(s, true)]]
    return rules.mayRaise(s) ? [[`Truc! Make it ${s.stake * 2}`, { x: this.W / 2, y: 178 }, () => rules.raise(s)]] : []
  }

  touchDown(id, x, y, pl) {
    const s = this.s, l = this.lp(x, y, pl), o = pl === s.turn && this.options.find(([, at]) => Math.abs(at.x - l.x) < 78 && Math.abs(at.y - l.y) < 25)
    if (!o) return super.touchDown(id, x, y, pl)
    this.s = o[2]()
    this.turn = this.s.turn
    sfx(this.s.asked ? 'go' : 'pop')
    buzz(10)
    if (this.s.asked) return this.pop('Truc!', { size: 46, color: C.yellow, hold: 0.4 })
    if (this.s.ended === s.ended) return this.pop(`${this.s.stake} points!`, { size: 34, color: C.white, hold: 0.4 })
    this.news(this.s.ended)
    const won = rules.winner(this.s)
    if (won !== null) this.finish(won)
  }

  news({ best, got, fold }) {
    if (best < 0) return this.pop('Nobody’s hand', { size: 28, color: C.white, hold: 0.6 })
    this.pop(`${fold ? 'They give up!' : 'Hand won!'} +${got}`, { players: [best], size: 32, color: C.yellow, hold: 0.6 })
    if (fold) this.pop(`Given up: +${got} for them`, { players: [1 - best], size: 24, color: C.white, hold: 0.6 })
  }

  draw(ctx) {
    super.draw(ctx)
    const s = this.s
    for (const [text, at] of this.options) this.button(ctx, text, at, s.turn, text === 'Give up' ? '#FFB3AB' : C.yellow, s.asked ? 146 : 190)
    if (!s.asked || this.over) return
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, pl === s.turn ? 222 : 170, pl)
      label(ctx, pl === s.turn ? `They say Truc! Now ${s.stake}, then ${s.stake * 2}` : 'Will they dare?', t.x, t.y, 18, { angle: this.angle(pl), fill: pl === s.turn ? C.yellow : C.white })
    }
  }

  status(pl) {
    const s = this.s
    return `Tricks ${rules.tricks(s, pl)} – ${rules.tricks(s, 1 - pl)} · points ${s.points[pl]} – ${s.points[1 - pl]} · first to ${rules.GOAL}`
  }

  drawDeck(ctx, a) { label(ctx, `Stake ${this.s.stake}`, this.w / 2 + 140, this.midY, 18, { angle: a, fill: C.yellow }) }
}
