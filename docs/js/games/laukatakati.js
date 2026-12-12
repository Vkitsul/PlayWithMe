// Lau Kata Kati (rules in rules/laukatakati.js): two triangles meeting at one point. Step along a line, jump to
// take; taking is compulsory and a man keeps jumping while it can.

import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/laukatakati.js'

const { SIZE, MID, LINES } = rules

export class LauKataKati extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get oneTap() { return true }
  get hint() { return 'Step along a line · jump a neighbour to take it, you must when you can, and keep jumping · take them all' }

  setup() {
    this.sx = Math.min(54, (this.W - 60) / 6)
    this.gy = Math.min(80, (this.field.h / 2 - 150) / 3)
    this.r = 19
  }

  /** Blue's triangle opens below the middle point, Red's above. */
  spot(i) {
    if (i === MID) return { x: this.w / 2, y: this.midY }
    const pl = i < MID ? 0 : 1, n = i - pl * 10, k = Math.floor(n / 3) + 1, j = (n % 3) - 1
    return { x: this.w / 2 + j * k * this.sx, y: this.midY + (pl ? -1 : 1) * k * this.gy }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const h = 3 * this.gy + 40, wd = 6 * this.sx + 80
    box(ctx, this.w / 2 - wd / 2, this.midY - h, wd, 2 * h, '#C98A4B', { stroke: C.ink, line: 5, r: 28 })
    ctx.lineCap = 'round'
    for (const [lw, color] of [[9, C.ink], [4, '#FFE9C2']]) {
      ctx.beginPath()
      for (const l of LINES) {
        const a = this.spot(l[0]), b = this.spot(l[l.length - 1])
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }
      ctx.lineWidth = lw
      ctx.strokeStyle = color
      ctx.stroke()
    }
    for (let i = 0; i < SIZE; i++) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, 8)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
  }

  played(m, pl) {
    if (m.over === null) return
    const p = this.spot(m.over)
    this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 14, 6)
  }

  turnText() { return this.s.chain !== null ? 'Keep jumping' : super.turnText() }
  status(pl) { return `Men: you ${this.rules.count(this.s, pl)} · them ${this.rules.count(this.s, 1 - pl)}` }
}
