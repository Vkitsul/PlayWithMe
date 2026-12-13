// Sixteen Soldiers (rules in rules/sixteensoldiers.js): Lau Kata Kati (games/laukatakati.js) on a square with two hills.

import { C, box, disc, seg } from '../draw.js'
import { LauKataKati } from './laukatakati.js'
import * as rules from '../rules/sixteensoldiers.js'

export class SixteenSoldiers extends LauKataKati {
  get rules() { return rules }
  get count() { return rules.SIZE }

  setup() {
    this.sx = (this.w - 96) / 4
    this.gy = 64
    this.r = 18
  }

  spot(i) { const { x, y } = rules.SPOTS[i]; return { x: this.w / 2 + (x - 2) * this.sx, y: this.midY - y * this.gy } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const h = this.gy * 4 + 32
    box(ctx, 12, this.midY - h, this.w - 24, h * 2, '#D9A05E', { stroke: C.ink, line: 6, r: 28 })
    for (const [w, col] of [[8, C.ink], [3.5, '#FFE9C2']]) for (const l of rules.LINES) { const p = this.spot(l[0]), q = this.spot(l.at(-1)); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
    for (let i = 0; i < rules.SIZE; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 7, C.ink, 0, false) }
  }
}
