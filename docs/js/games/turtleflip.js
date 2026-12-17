// Turtle Flip (rules in rules/turtleflip.js): turn a shell-up turtle onto its back, and maybe one nearer the pond.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/turtleflip.js'

const { TURTLES, UP } = rules

export class TurtleFlip extends TurnBoard {
  get rules() { return rules }
  get count() { return TURTLES }
  get slides() { return false }
  get hint() { return 'Tap a shell-up turtle to turn it over, then tap it again, or one nearer the pond to turn that too · last move wins' }

  setup() {
    this.cell = Math.min((this.field.h - 300) / (TURTLES + 1), 36)
    this.r = this.cell * 0.72
  }

  /** The turtles zigzag down the middle with the pond at the top end, beyond index 0. */
  spot(i) { return { x: this.w / 2 + (i % 2 ? 1 : -1) * this.cell * 0.95, y: this.midY + (i - (TURTLES - 1) / 2 + 0.5) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    const k = this.cell, top = this.spot(0).y, x = this.w / 2
    box(ctx, x - k * 2.2, top - k, k * 4.4, (TURTLES + 1) * k, '#E8C98F', { stroke: C.ink, line: 4, r: 24 })
    box(ctx, x - k * 2.2, top - k * 2.1, k * 4.4, k * 1.2, '#4FB4FF', { stroke: C.ink, line: 4, r: 16 })
    for (const d of [-1.1, 0.2, 1.3]) seg(ctx, x + d * k - 7, top - k * 1.5, x + d * k + 7, top - k * 1.5, 'rgba(255,255,255,0.7)', 3)
  }

  /** A turtle seen from above, walking to the pond; or on its back, paddling with its feet in the air. */
  piece(ctx, x, y, v, i) {
    const r = this.r * 0.74, up = v === UP, kick = up ? 0 : Math.sin(this.time * 5 + i) * 0.25
    ctx.save()
    ctx.translate(x, y)
    if (!up) ctx.rotate(Math.sin(this.time * 2 + i) * 0.12)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) disc(ctx, sx * r * (0.86 + kick * sy), sy * r * 0.66, r * 0.3, '#9BE37E', 2.5, false)
    disc(ctx, 0, -r * 1.08, r * 0.4, '#9BE37E', 2.5, false)
    for (const sx of [-1, 1]) disc(ctx, sx * r * 0.16, -r * 1.16, r * 0.08, C.ink, 0, false)
    disc(ctx, 0, 0, r, up ? '#4E9E45' : '#F2D27A', 3)
    if (up) {
      disc(ctx, 0, 0, r * 0.4, '#7FD36F', 2, false)
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3, c = Math.cos(a), d = Math.sin(a)
        seg(ctx, c * r * 0.42, d * r * 0.42, c * r * 0.88, d * r * 0.88, C.ink, 2)
      }
    } else for (const d of [-0.36, 0, 0.36]) seg(ctx, -r * 0.5, d * r, r * 0.5, d * r, '#C9A06B', 2.5)
    ctx.restore()
    if (this.pick === i) disc(ctx, x, y, r * 0.34, PLAYER_COLOR[this.s.turn], 2.5)
  }

  turnText() { return this.pick === null ? 'Pick a shell-up turtle' : 'Again to stop, or one nearer the pond' }
  status(pl) { return pl === this.s.turn ? `${this.s.board.filter(v => v === UP).length} shells up` : null }
}
