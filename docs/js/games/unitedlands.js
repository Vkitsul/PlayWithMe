// United Lands (rules in rules/unitedlands.js): fewest separate lands, on an island of six-sided fields.

import { C, PLAYER_COLOR } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/unitedlands.js'

const { N, SIZE, CELLS } = rules

export class UnitedLands extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get hint() { return 'Fields side by side are one land · when the island is full, fewer lands win · with as many, the bigger one' }
  get reach() { return this.s1 * 0.98 }

  setup() {
    this.s1 = (this.w - 26) / (N * Math.sqrt(3))
    this.r = this.s1 * 0.66
  }

  spot(i) {
    const { r, k } = CELLS[i]
    return { x: this.w / 2 + (k - r / 2) * this.s1 * Math.sqrt(3), y: this.midY + (r - N * 0.58) * this.s1 * 1.5 }
  }

  six(ctx, p, r, fill, line = 0) {
    ctx.beginPath()
    for (let k = 0; k < 6; k++) ctx.lineTo(p.x + Math.sin((k * Math.PI) / 3) * r, p.y - Math.cos((k * Math.PI) / 3) * r)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (!line) return
    ctx.lineWidth = line
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    for (const [grow, fill] of [[1.62, C.ink], [1.44, '#F6D27A'], [1.02, C.ink]]) for (let i = 0; i < SIZE; i++) this.six(ctx, this.spot(i), this.s1 * grow, fill)
    for (let i = 0; i < SIZE; i++) this.six(ctx, this.spot(i), this.s1 * 0.95, (CELLS[i].r + CELLS[i].k) % 3 ? '#CBE8A4' : '#B9DE8E')
  }

  draw(ctx) {
    this.s.board.forEach((v, i) => { if (v >= 0) this.six(ctx, this.spot(i), this.s1 * 0.95, PLAYER_COLOR[v], 2.5) })
    super.draw(ctx)
  }

  turnText() { return 'Take a field' }

  status(pl) {
    const n = p => rules.lands(this.s.board, p).length
    return `Lands: you ${n(pl)} · them ${n(1 - pl)} · fewer wins`
  }
}
