// Fighting Serpents (rules in rules/serpents.js): Lau Kata Kati (games/laukatakati.js) on a long zigzag board.

import { C, box, disc, seg } from '../draw.js'
import { LauKataKati } from './laukatakati.js'
import * as rules from '../rules/serpents.js'

export class Serpents extends LauKataKati {
  get rules() { return rules }
  get count() { return rules.SIZE }

  setup() {
    this.sx = (this.w - 70) / 8
    this.gy = 92
    this.r = 16
  }

  spot(i) { const [x, y] = rules.place(i); return { x: this.w / 2 + x * this.sx, y: this.midY + y * this.gy } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    box(ctx, 8, this.midY - this.gy - 40, this.w - 16, 2 * this.gy + 80, '#D9A05E', { stroke: C.ink, line: 6, r: 30 })
    for (const [w, col] of [[8, C.ink], [3.5, '#FFE9C2']]) for (const l of rules.LINES) { const p = this.spot(l[0]), q = this.spot(l.at(-1)); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
    for (let i = 0; i < rules.SIZE; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 7, C.ink, 0, false) }
  }
}
