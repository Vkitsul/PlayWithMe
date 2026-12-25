// Four Not Three (rules in rules/fournotthree.js): four in a line wins, three in a line loses.

import { C, PLAYER_COLOR, blob, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/fournotthree.js'

const { N, CELLS } = rules

export class FourNotThree extends TurnBoard {
  get rules() { return rules }
  get count() { return CELLS.length }
  get hint() { return 'Place a bee · four in a straight line wins · but three in a line loses!' }

  setup() {
    this.g = Math.min((this.W - 20) / (2 * N - 1), (this.field.h - 280) / ((2 * N - 1) * 0.87), 50)
    this.r = this.g * 0.4
  }

  spot(i) {
    const [q, r] = CELLS[i]
    return { x: this.w / 2 + (q + r / 2) * this.g, y: this.midY + r * this.g * 0.87 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    for (let i = 0; i < CELLS.length; i++) {
      const p = this.spot(i)
      // A cell of the honeycomb: wax walls and honey standing in it.
      this.six(ctx, p.x, p.y, this.g * 0.58, '#F0A92E', 3)
      this.six(ctx, p.x, p.y, this.g * 0.44, i % 3 ? '#FFD35C' : '#FFC93D')
      disc(ctx, p.x - this.g * 0.14, p.y - this.g * 0.17, this.g * 0.05, 'rgba(255,255,255,0.8)', 0, false)
    }
  }

  six(ctx, x, y, r, fill, line = 0) {
    ctx.beginPath()
    for (let k = 0; k < 6; k++) ctx.lineTo(x + Math.sin((k * Math.PI) / 3) * r, y - Math.cos((k * Math.PI) / 3) * r)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (!line) return
    ctx.lineJoin = 'round'
    ctx.lineWidth = line
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  /** A bee: buzzing wings, feelers, and two stripes across its player's color. */
  piece(ctx, x, y, v, i) {
    const r = this.r * 0.95, flap = Math.sin(this.time * 40 + i) * 0.12
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    for (const e of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(e * r * 0.85, -r * 0.55, r * 0.62, r * 0.36, e * (-0.6 + flap), 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
      seg(ctx, e * r * 0.25, -r * 0.8, e * r * 0.42, -r * 1.3, C.ink, 2.2)
      disc(ctx, e * r * 0.42, -r * 1.32, r * 0.13, C.ink, 0, false)
    }
    ctx.restore()
    blob(ctx, x, y, r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r - 1, 0, Math.PI * 2)
    ctx.clip()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    for (const u of [0.55, 0.88]) seg(ctx, -r, u * r, r, u * r, C.ink, r * 0.15)
    ctx.restore()
  }

  played(m, pl) {
    const r = this.s.result
    if (r === pl) this.pop('Four in a row!', { size: 40, color: C.yellow, hold: 1 })
    else if (r === 1 - pl) this.pop('Three in a row… oops!', { size: 34, color: C.yellow, hold: 1 })
  }
}
