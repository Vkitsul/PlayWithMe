// Seesaw (rules in rules/seesaw.js): set each weight on the plank; tip it past the limit and you lose.

import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/seesaw.js'

const { SLOTS, MID, LIMIT } = rules

export class Seesaw extends TurnBoard {
  get rules() { return rules }
  get count() { return SLOTS }
  get hint() { return 'Set the next weight on the plank · tip it over and you lose' }

  setup() {
    this.slot = Math.min((this.W - 20) / SLOTS, 44)
    this.r = this.slot * 0.5
    this.tilt = 0
  }

  /** Slots along the tilted plank; the dots for placing sit just above it. */
  spot(i) {
    const d = (i - MID) * this.slot, a = this.tilt
    return { x: this.w / 2 + Math.cos(a) * d, y: this.midY + Math.sin(a) * d }
  }

  get reach() { return this.slot * 0.6 }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  piece() {}

  draw(ctx) {
    const t = rules.torque(this.s), goal = Math.max(-1, Math.min(1, t / LIMIT)) * (this.over && this.won !== null && this.won >= 0 && Math.abs(t) > LIMIT ? 0.5 : 0.22)
    this.tilt += (goal - this.tilt) * 0.12
    const cx = this.w / 2, cy = this.midY, len = this.slot * SLOTS + 20
    // The pivot, then the plank and its weights, all turned by the tilt.
    ctx.beginPath()
    ctx.moveTo(cx, cy + 6)
    ctx.lineTo(cx - 26, cy + 50)
    ctx.lineTo(cx + 26, cy + 50)
    ctx.closePath()
    ctx.fillStyle = '#8A5230'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(this.tilt)
    box(ctx, -len / 2, -6, len, 14, '#C98B4F', { stroke: C.ink, line: 4, r: 6 })
    this.s.stacks.forEach((st, i) => st.forEach((b, k) => {
      const s = this.slot - 6, h = 12 + b.w * 9, below = st.slice(0, k).reduce((a, q) => a + 12 + q.w * 9 + 2, 0)
      box(ctx, (i - MID) * this.slot - s / 2, -8 - below - h, s, h, PLAYER_COLOR[b.pl], { stroke: C.ink, line: 3, r: 5 })
      label(ctx, String(b.w), (i - MID) * this.slot, -8 - below - h / 2, 14, { fill: C.white })
    }))
    ctx.restore()
    super.draw(ctx)
    // The next weight, waiting beside the player to move.
    if (!this.over && this.s.placed < this.s.weights.length) {
      const pl = this.s.turn, p = this.sp(this.W / 2, 128, pl), w = this.s.weights[this.s.placed]
      box(ctx, p.x - 26, p.y - 8 - w * 5, 52, 16 + w * 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 })
      label(ctx, String(w), p.x, p.y, 18, { angle: this.angle(pl), fill: C.white })
    }
  }

  turnText() { return 'Place the weight' }
  status(pl) {
    const t = rules.torque(this.s)
    return pl === this.s.turn ? `Lean ${Math.abs(t)} of ${LIMIT}` : null
  }
}
