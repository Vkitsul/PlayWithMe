// Pretwa (rules in rules/pretwa.js): Lau Kata Kati (games/laukatakati.js) on a round board.

import { C, circle, disc, seg } from '../draw.js'
import { LauKataKati } from './laukatakati.js'
import * as rules from '../rules/pretwa.js'

export class Pretwa extends LauKataKati {
  get rules() { return rules }
  get hint() { return 'Step along a line or a ring · jump a neighbour to take it, you must when you can, and keep jumping · take them all' }

  setup() {
    this.R = this.w / 2 - 40
    this.r = 19
  }

  spot(i) {
    if (i === rules.MID) return { x: this.w / 2, y: this.midY }
    const pl = i < rules.MID ? 0 : 1, n = i - pl * 10, k = Math.floor(n / 3) + 1, j = (n % 3) - 1, a = (pl ? -Math.PI / 2 : Math.PI / 2) + (pl ? j : -j) * (Math.PI / 3)
    return { x: this.w / 2 + Math.cos(a) * this.R * (k / 3), y: this.midY + Math.sin(a) * this.R * (k / 3) }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    disc(ctx, this.w / 2, this.midY, this.R + 30, '#C98A4B', 6)
    for (const [w, col] of [[9, C.ink], [4, '#FFE9C2']]) {
      for (const k of [1, 2, 3]) { circle(ctx, this.w / 2, this.midY, (this.R * k) / 3); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
      for (const i of [6, 7, 8]) { const p = this.spot(i); seg(ctx, p.x, p.y, 2 * (this.w / 2) - p.x, 2 * this.midY - p.y, col, w) }
    }
    for (let i = 0; i < rules.SIZE; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 8, C.ink, 0, false) }
  }
}
