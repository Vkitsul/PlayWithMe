// Corner the Queen (rules in rules/queen.js): move the shared queen left, down or diagonally down-left. Whoever
// puts her on the star wins.

import { C, box, disc, label, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/queen.js'

const { N } = rules

export class CornerTheQueen extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get oneTap() { return false }
  get reach() { return this.cell * 0.6 }
  get hint() { return 'Move the queen toward the star, straight or diagonally · land on it to win' }

  setup() {
    this.cell = Math.min(this.W - 24, this.field.h - 250) / N
    this.r = this.cell * 0.46
  }

  /** Row 0 is the bottom of the screen, column 0 the left: the star corner is bottom left. */
  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 10, a.y - k / 2 - 10, N * k + 20, N * k + 20, '#7A4A2A', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      ctx.fillStyle = (Math.floor(i / N) + (i % N)) % 2 ? '#F7E3BC' : '#C99A62'
      ctx.fillRect(p.x - k / 2, p.y - k / 2, k, k)
    }
    const z = this.spot(0)
    label(ctx, '★', z.x, z.y, k * 0.9, { fill: C.yellow })
  }

  piece(ctx, x, y) {
    // One queen for both, so her crown is drawn from straight above: points all round, a jewel on each.
    const r = this.r
    disc(ctx, x + 2, y + 6, r, 'rgba(60,30,14,0.35)', 0, false)
    disc(ctx, x, y, r, '#B98CFF', 3.5, false)
    ctx.beginPath()
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + this.time * 0.25, d = r * (k % 2 ? 0.56 : 0.95); ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#FFD24A'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + this.time * 0.25; disc(ctx, x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88, r * 0.13, k % 2 ? C.white : '#FF6B8A', 0, false) }
    disc(ctx, x, y, r * 0.3, '#8A5CC9', 1.5, false)
    shine(ctx, x, y, r * 0.3)
  }

  turnText() { return this.pick === null ? 'Tap the queen' : 'Tap where she goes' }
}
