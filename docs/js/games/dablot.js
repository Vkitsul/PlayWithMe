// Dablot (rules in rules/dablot.js): warriors, a prince and a king on a board of squares and diagonals.

import { C, PLAYER_COLOR, blob, box, circle, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/dablot.js'

const { SIZE, COLS, ROWS } = rules

export class Dablot extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get hint() { return 'Warriors step forward, crowns any way after the first take · jump a man of your rank or lower, you must when you can' }
  get reach() { return this.r * 1.35 }

  setup() {
    this.k = Math.min(38, (this.w - 60) / (2 * COLS - 2), (this.field.h - 300) / (2 * ROWS - 2))
    this.r = this.k * 0.46
  }

  at(x, y) { return { x: this.w / 2 + (x - COLS + 1) * this.k, y: this.midY - (y - ROWS + 1) * this.k } }
  spot(i) { const { x, y } = rules.place(i); return this.at(x, y) }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    const X = 2 * COLS - 2, Y = 2 * ROWS - 2, a = this.at(0, Y), pad = 26
    box(ctx, a.x - pad, a.y - pad, X * this.k + 2 * pad, Y * this.k + 2 * pad, '#D9A066', { stroke: C.ink, line: 6, r: 22 })
    const line = (...l) => { const [p, q] = [this.at(l[0], l[1]), this.at(l[2], l[3])]; seg(ctx, p.x, p.y, q.x, q.y, '#7A4E2B', 4) }
    for (let x = 0; x <= X; x += 2) line(x, 0, x, Y)
    for (let y = 0; y <= Y; y += 2) line(0, y, X, y)
    for (let x = 0; x < X; x += 2) for (let y = 0; y < Y; y += 2) { line(x, y, x + 2, y + 2); line(x + 2, y, x, y + 2) }
    for (let i = 0; i < SIZE; i++) { const p = this.spot(i); circle(ctx, p.x, p.y, 5); ctx.fillStyle = '#7A4E2B'; ctx.fill() }
  }

  piece(ctx, x, y, { pl, rank }, i) {
    const a = this.angle(pl), r = this.r * [0.9, 1.05, 1.2][rank]
    blob(ctx, x, y, r, PLAYER_COLOR[pl], { angle: a, blink: (this.time + i * 0.37) % 4 > 3.88 })
    if (!rank) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.beginPath()
    for (const [dx, dy] of [[-10, -r + 4], [-12, -r - 10], [-5, -r - 4], [0, -r - 13], [5, -r - 4], [12, -r - 10], [10, -r + 4]]) ctx.lineTo(dx, dy)
    ctx.closePath()
    ctx.fillStyle = rank === 2 ? C.yellow : C.white
    ctx.fill()
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  played(m, pl) {
    if (m.over === null) return
    const p = this.spot(m.over)
    this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 12, 8)
  }

  turnText() { return this.s.chain !== null ? 'Jump on!' : super.turnText() }
  status(pl) {
    const left = rules.QUIET - this.s.quiet, m = k => rules.strength(this.s, k)
    return `Strength ${m(pl)} · them ${m(1 - pl)}${left <= 12 ? ` · ${left} moves left` : ''}`
  }
}
