// Watermelon Chess (rules in rules/watermelon.js): step along the lines, shut the others in.

import { C, circle, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/watermelon.js'

export class Watermelon extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.POINTS }
  get hint() { return 'Step along a line · pieces with no free point beside them are taken · fewer than three left and you lose' }

  setup() {
    this.R = this.w / 2 - 34
    this.r = this.R * 0.115
    this.spots = Array.from({ length: rules.POINTS }, (_, i) => {
      const kind = Math.ceil(i / 4), k = (i + 3) % 4, a = Math.PI / 2 + k * (Math.PI / 2) + (kind === 4 ? -0.42 : kind === 5 ? 0.42 : 0), far = [0, 0.27, 0.62, 1, 1, 1][kind] * this.R
      return { x: this.w / 2 + Math.cos(a) * far, y: this.midY + Math.sin(a) * far }
    })
  }

  spot(i) { return this.spots[i] }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const x = this.w / 2, y = this.midY, p = i => this.spot(i)
    disc(ctx, x, y, this.R + 24, '#3F9A55', 6)
    disc(ctx, x, y, this.R + 12, '#D8F0C0', 0, false)
    disc(ctx, x, y, this.R + 6, '#FF7B78', 0, false)
    ctx.lineWidth = 5
    ctx.strokeStyle = '#8C2F3C'
    for (const r of [this.R, this.R * 0.27]) { circle(ctx, x, y, r); ctx.stroke() }
    for (let k = 0; k < 4; k++) {
      seg(ctx, x, y, p(9 + k).x, p(9 + k).y, '#8C2F3C', 5)
      // A bow from rim to rim through its middle point.
      const a = p(13 + k), b = p(17 + k), m = p(5 + k)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.quadraticCurveTo(2 * m.x - (a.x + b.x) / 2, 2 * m.y - (a.y + b.y) / 2, b.x, b.y)
      ctx.lineWidth = 5
      ctx.strokeStyle = '#8C2F3C'
      ctx.stroke()
    }
    for (let i = 0; i < rules.POINTS; i++) disc(ctx, p(i).x, p(i).y, 8, '#5A2630', 0, false)
  }

  played(m, pl, before) {
    for (const i of this.s.taken) { const p = this.spot(i); this.puff(p.x, p.y, C.white, 12, 8) }
    if (this.s.taken.length) this.pop(this.s.taken.length > 1 ? `${this.s.taken.length} taken!` : 'Taken!', { players: [pl], size: 30, color: C.yellow, hold: 0.2 })
  }

  status(pl) { return `You ${rules.men(this.s, pl)} · them ${rules.men(this.s, 1 - pl)}` }
}
