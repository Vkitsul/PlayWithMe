// Kayles (rules in rules/kayles.js): knock down one pin or two side by side. Whoever knocks the last one wins.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/kayles.js'

const { PINS } = rules

export class Kayles extends TurnBoard {
  get rules() { return rules }
  get count() { return PINS }
  get slides() { return false }
  get hint() { return 'Tap a pin, then the same pin or the one next to it · take the last pin to win' }

  setup() {
    this.g = Math.min(58, (this.field.h - 230) / PINS)
    this.r = Math.min(24, this.g * 0.46)
  }

  spot(i) { return { x: this.w / 2, y: this.midY + (i - (PINS - 1) / 2) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const a = this.spot(0), b = this.spot(PINS - 1)
    box(ctx, this.w / 2 - 78, a.y - this.g * 0.8 + 8, 156, b.y - a.y + this.g * 1.6, 'rgba(20,20,50,0.3)', { r: 24 })
    box(ctx, this.w / 2 - 78, a.y - this.g * 0.8, 156, b.y - a.y + this.g * 1.6, '#E7C08A', { stroke: C.ink, line: 5, r: 24 })
    for (const x of [-52, -26, 0, 26, 52]) seg(ctx, this.w / 2 + x, a.y - this.g * 0.7, this.w / 2 + x, b.y + this.g * 0.7, 'rgba(138,82,48,0.25)', 2)
    for (let i = 0; i < PINS; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, 6)
      ctx.fillStyle = 'rgba(122,74,38,0.4)'
      ctx.fill()
    }
  }

  /** A pin lying across the lane, so that neither player sees it upside down: neck to the left or right in turn. */
  piece(ctx, x, y, v, i) {
    const k = this.r / 20
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(i % 2 ? -k : k, k)
    const pin = () => {
      ctx.beginPath()
      ctx.moveTo(-46, -11)
      ctx.bezierCurveTo(-34, -20, -10, -20, 6, -10)
      ctx.bezierCurveTo(16, -5, 24, -5, 30, -9)
      ctx.bezierCurveTo(48, -18, 62, -6, 52, 6)
      ctx.bezierCurveTo(46, 13, 36, 11, 30, 8)
      ctx.bezierCurveTo(24, 5, 16, 5, 6, 10)
      ctx.bezierCurveTo(-10, 20, -34, 20, -46, 11)
      ctx.quadraticCurveTo(-50, 0, -46, -11)
      ctx.closePath()
    }
    ctx.translate(0, 5)
    pin()
    ctx.fillStyle = 'rgba(60,30,14,0.35)'
    ctx.fill()
    ctx.translate(0, -5)
    pin()
    ctx.fillStyle = this.pick === i ? '#FFE48A' : '#FFFDF7'
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const u of [12, 21]) seg(ctx, u, -20, u, 20, C.red, 5)
    seg(ctx, -44, 13, 4, 12, 'rgba(120,110,150,0.3)', 8)
    ctx.restore()
    pin()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, -34, -9, -14, -10, C.white, 4)
    ctx.restore()
  }

  turnText() { return this.pick === null ? 'Pick a pin' : 'Same pin, or one next to it' }

  played(m) {
    for (const i of new Set([m.from, m.to])) {
      const p = this.spot(i)
      this.puff(p.x, p.y, '#FFFFFF', 8, 4)
    }
    sfx('hit')
    buzz(14)
  }

  status(pl) { return pl === this.s.turn ? `${this.s.board.filter(v => v >= 0).length} pins left` : null }
}
