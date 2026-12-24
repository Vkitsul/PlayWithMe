// Seesaw (rules in rules/seesaw.js): set each weight on the plank; tip it past the limit and you lose.

import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { sfx } from '../engine.js'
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

  played(m) {
    this.fresh = { i: m.to, t: this.time }
    sfx('thud')
  }

  /** An iron weight standing on y = 0, w kilos, with a ring to lift it by. */
  weight(ctx, x, w, pl, s) {
    const h = 12 + w * 9
    ctx.save()
    ctx.translate(x, 0)
    ctx.beginPath()
    ctx.moveTo(-s / 2, 0)
    ctx.lineTo(-s * 0.4, -h)
    ctx.lineTo(s * 0.4, -h)
    ctx.lineTo(s / 2, 0)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = PLAYER_COLOR[pl]
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, -s * 0.3, -h + 5, -s * 0.36, -5, 'rgba(255,255,255,0.45)', 3)
    label(ctx, String(w), 0, -h / 2, 15, { fill: C.white })
    ctx.restore()
    return h
  }

  draw(ctx) {
    const t = rules.torque(this.s), tipped = this.over && Math.abs(t) > LIMIT, goal = Math.max(-1, Math.min(1, t / LIMIT)) * (tipped ? 0.5 : 0.22), dt = Math.min(0.03, Math.max(0, this.time - (this.stamp ?? this.time)))
    this.stamp = this.time
    // The plank has weight: it swings past, comes back and settles; a new weight knocks it.
    this.swing = (this.swing ?? 0) + ((goal - this.tilt) * 60 - (this.swing ?? 0) * 5) * dt
    this.tilt += this.swing * dt
    if (tipped) this.fell ??= this.time
    const cx = this.w / 2, cy = this.midY, len = this.slot * SLOTS + 20, slide = this.fell ? (this.time - this.fell) ** 2 * 420 * Math.sign(t) : 0
    ctx.beginPath()
    ctx.ellipse(cx, cy + 54, len * 0.42, 9, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(36,33,59,0.2)'
    ctx.fill()
    // The pivot, then the plank and its weights, all turned by the tilt.
    ctx.beginPath()
    ctx.moveTo(cx, cy + 2)
    ctx.lineTo(cx - 30, cy + 52)
    ctx.lineTo(cx + 30, cy + 52)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#9AA3B8'
    ctx.fill()
    ctx.lineWidth = 4.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, cx - 8, cy + 20, cx - 19, cy + 44, 'rgba(255,255,255,0.5)', 4)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(this.tilt)
    box(ctx, -len / 2, -6, len, 14, '#C98B4F', { stroke: C.ink, line: 4, r: 6 })
    box(ctx, -len / 2 + 6, -3, len - 12, 3, 'rgba(255,255,255,0.3)', { r: 1.5 })
    for (let i = 0; i < SLOTS; i++) disc(ctx, (i - MID) * this.slot, 3, i === MID ? 4 : 2.5, i === MID ? C.yellow : '#8A5230', i === MID ? 2 : 0, false)
    this.s.stacks.forEach((st, i) => {
      let high = 8
      st.forEach((b, k) => {
        const u = this.fresh?.i === i && k === st.length - 1 ? Math.min(1, (this.time - this.fresh.t) / 0.22) : 1
        ctx.save()
        ctx.translate((i - MID) * this.slot + slide * (1 + k * 0.15), -high - 90 * (1 - u * u))
        if (slide) ctx.rotate(Math.sign(t) * Math.min(3, Math.abs(slide) * 0.012))
        high += this.weight(ctx, 0, b.w, b.pl, this.slot - 5) + 2
        ctx.restore()
      })
    })
    disc(ctx, 0, 1, 6, '#FF7A6B', 3, false)
    ctx.restore()
    super.draw(ctx)
    // The next weight, dangling beside the player to move.
    if (!this.over && this.s.placed < this.s.weights.length) {
      const pl = this.s.turn, w = this.s.weights[this.s.placed]
      this.facing(ctx, this.W / 2, 112, pl, () => { ctx.rotate(Math.sin(this.time * 3) * 0.05); this.weight(ctx, 0, w, pl, 50) })
    }
  }

  turnText() { return 'Place the weight' }
  status(pl) {
    const t = rules.torque(this.s)
    return pl === this.s.turn ? `Lean ${Math.abs(t)} of ${LIMIT}` : null
  }
}
