// Chopsticks (rules in rules/chopsticks.js): tap one of your hands, then one of theirs to add fingers, or your other
// hand to pass one finger across.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/chopsticks.js'

export class Chopsticks extends TurnBoard {
  get rules() { return rules }
  get count() { return 4 }
  get slides() { return false }
  get hint() { return 'Tap your hand, then theirs to add your fingers, or your other hand to pass one · five is out' }

  setup() { this.r = Math.min(this.W * 0.16, 62) }

  /** Each player's two hands sit on their own side, left and right as they see them. */
  spot(i) {
    const pl = i < 2 ? 0 : 1, k = i % 2
    return this.sp(this.W * (k ? 0.7 : 0.3), this.H * 0.55, pl)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  /** A palm with `n` fingers up, pointing toward the other player; a fist when the hand is out. */
  piece(ctx, x, y, h, i) {
    const a = this.angle(h.pl), r = this.r
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    for (let k = 0; k < h.n; k++) {
      const fx = (k - (h.n - 1) / 2) * r * 0.36
      box(ctx, fx - r * 0.14, -r * 1.35, r * 0.28, r * 0.9, '#FFD8B0', { stroke: C.ink, line: 3, r: r * 0.14 })
    }
    disc(ctx, 0, 0, r * 0.62, h.n ? '#FFD8B0' : '#E0B892', 3)
    box(ctx, -r * 0.45, r * 0.4, r * 0.9, r * 0.5, PLAYER_COLOR[h.pl], { stroke: C.ink, line: 3, r: 6 })
    ctx.restore()
    const t = this.sp(this.W * (i % 2 ? 0.7 : 0.3), this.H * 0.55 - this.r * 1.2, h.pl)
    label(ctx, h.n ? String(h.n) : 'out', t.x, t.y, 20, { angle: a, fill: h.n ? C.white : '#FFB3BB' })
  }

  turnText() { return this.pick === null ? 'Pick one of your hands' : 'Their hand to add, yours to pass one' }
  status(pl) { return pl === this.s.turn ? `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` : null }
}
