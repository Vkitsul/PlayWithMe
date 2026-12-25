// Phutball (rules in rules/phutball.js): place a man, or jump the ball over men; Blue scores at the top.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/phutball.js'

const { COLS, ROWS, MAN, BALL, point, index } = rules

export class Phutball extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * (ROWS + 2) }
  get hint() { return 'Place a cone on any crossing, or tap the ball and jump it over a line of cones, taking them · Blue scores at the top' }

  setup() {
    this.cell = Math.min((this.W - 30) / (COLS - 1), (this.field.h - 250) / (ROWS + 1), 46)
    this.r = this.cell * 0.4
  }

  get reach() { return this.cell * 0.55 }

  spot(i) {
    const { x, y } = point(i)
    return { x: this.w / 2 + (x - (COLS - 1) / 2) * this.cell, y: this.midY + (y - (ROWS - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell, a = this.spot(index(0, 0)), b = this.spot(index(COLS - 1, ROWS - 1))
    // Goals with nets behind either end, then the pitch in mown stripes.
    for (const [y, up, col] of [[a.y - k * 0.6, -1, C.red], [b.y + k * 0.6, 1, C.blue]]) {
      const w = b.x - a.x, h = k * 0.75, top = up < 0 ? y - h : y
      box(ctx, a.x, top, w, h, 'rgba(255,255,255,0.35)', { stroke: C.ink, line: 9, r: 6 })
      box(ctx, a.x, top, w, h, null, { stroke: col, line: 4.5, r: 6 })
      for (let x = a.x + 12; x < a.x + w - 6; x += 12) seg(ctx, x, top + 3, x, top + h - 3, 'rgba(255,255,255,0.8)', 1.5)
      for (const v of [0.35, 0.68]) seg(ctx, a.x + 4, top + h * v, a.x + w - 4, top + h * v, 'rgba(255,255,255,0.8)', 1.5)
    }
    box(ctx, a.x - k * 0.6, a.y - k * 0.6 + 7, b.x - a.x + k * 1.2, b.y - a.y + k * 1.2, 'rgba(30,60,20,0.4)', { r: 10 })
    box(ctx, a.x - k * 0.6, a.y - k * 0.6, b.x - a.x + k * 1.2, b.y - a.y + k * 1.2, '#4FA84A', { stroke: C.ink, line: 4, r: 10 })
    for (let y = 0; y < ROWS; y += 2) box(ctx, a.x - k * 0.6 + 2, a.y + (y - 0.5) * k, b.x - a.x + k * 1.2 - 4, k, 'rgba(255,255,255,0.1)')
    for (let x = 0; x < COLS; x++) {
      const p = this.spot(index(x, 0)), q = this.spot(index(x, ROWS - 1))
      seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.45)', 1.5)
    }
    for (let y = 0; y < ROWS; y++) {
      const p = this.spot(index(0, y)), q = this.spot(index(COLS - 1, y))
      seg(ctx, p.x, p.y, q.x, q.y, y === 0 ? C.red : y === ROWS - 1 ? C.blue : 'rgba(255,255,255,0.45)', y === 0 || y === ROWS - 1 ? 4 : 1.5)
    }
  }

  piece(ctx, x, y, v) {
    const r = this.r
    if (v === MAN) {
      // A training cone from above: it belongs to nobody.
      box(ctx, x - r * 0.8, y - r * 0.8 + 3, r * 1.6, r * 1.6, 'rgba(20,50,20,0.35)', { r: 4 })
      box(ctx, x - r * 0.95, y - r * 0.95, r * 1.9, r * 1.9, '#FF8F3A', { stroke: C.ink, line: 2, r: 4 })
      disc(ctx, x, y, r * 0.68, C.white, 0, false)
      disc(ctx, x, y, r * 0.42, '#FF6B2E', 0, false)
      disc(ctx, x, y, r * 0.15, C.white, 0, false)
    } else if (v === BALL) {
      disc(ctx, x, y, r * 1.05, '#FFFFFF', 3)
      for (let k = 0; k < 5; k++) { const w = (k / 5) * Math.PI * 2 - Math.PI / 2; seg(ctx, x + Math.cos(w) * r * 0.36, y + Math.sin(w) * r * 0.36, x + Math.cos(w) * r * 0.75, y + Math.sin(w) * r * 0.75, C.ink, 1.8); disc(ctx, x + Math.cos(w) * r * 0.82, y + Math.sin(w) * r * 0.82, r * 0.16, C.ink, 0, false) }
      ctx.beginPath()
      for (let k = 0; k < 5; k++) { const w = (k / 5) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(x + Math.cos(w) * r * 0.42, y + Math.sin(w) * r * 0.42) }
      ctx.closePath()
      ctx.fillStyle = PLAYER_COLOR[this.s.turn]
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  turnText() { return this.s.chain ? 'Jump again, or tap the ball to stop' : this.pick === null ? 'Place a cone or tap the ball' : 'Jump' }
}
