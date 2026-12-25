// Chopsticks (rules in rules/chopsticks.js): tap one of your hands, then one of theirs to add fingers, or your other
// hand to pass one finger across.

import { C, PLAYER_COLOR, fingers, label } from '../draw.js'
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

  /** A hand with `n` fingers up, pointing toward the other player; one that is out lies there as a grey fist. */
  piece(ctx, x, y, h, i) {
    const a = this.angle(h.pl), r = this.r
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    const k = (r / 58) * (this.pick === i ? 1.08 : 1)
    ctx.beginPath()
    ctx.ellipse(4, r * 0.85, r * 0.75, r * 0.2, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(60,30,14,0.3)'
    ctx.fill()
    ctx.scale(i % 2 ? -k : k, k)
    ctx.rotate(h.n ? Math.sin(this.time * 2 + i) * 0.04 : 0.5)
    fingers(ctx, h.n ? PLAYER_COLOR[h.pl] : '#A7A3B8', h.n)
    ctx.restore()
    const t = this.sp(this.W * (i % 2 ? 0.7 : 0.3), this.H * 0.55 + this.r * 1.75, h.pl)
    label(ctx, h.n ? String(h.n) : 'out', t.x, t.y, 20, { angle: a, fill: h.n ? C.white : '#FFB3BB' })
  }

  turnText() { return this.pick === null ? 'Pick one of your hands' : 'Add to theirs, or pass to yours' }
  status(pl) { return pl === this.s.turn ? `${Math.max(0, rules.QUIET - this.s.plies)} moves to a draw` : null }
}
