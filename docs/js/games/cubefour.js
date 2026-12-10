// Cube Four (rules in rules/cubefour.js): four layers of a 4 by 4 by 4 cube. Four in a line, any direction.

import { C, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/cubefour.js'

const { N } = rules

export class CubeFour extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.SIZE }
  get reach() { return this.cell * 0.55 }
  get hint() { return 'Four in a line wins: across a layer, straight through the layers, or corner to corner' }

  setup() {
    this.cell = Math.min((this.W - 30) / 9, (this.field.h - 270) / 9.6)
    this.r = this.cell * 0.36
  }

  /** Layers 1 and 2 at the bottom, 3 and 4 at the top. */
  layer(z) { return { x: this.w / 2 + (z % 2 ? 1 : -1) * this.cell * 2.3, y: this.midY + (z < 2 ? 1 : -1) * this.cell * 2.45 } }

  spot(i) {
    const z = Math.floor(i / (N * N)), o = this.layer(z), x = i % N, y = Math.floor(i / N) % N
    return { x: o.x + (x - 1.5) * this.cell, y: o.y + (1.5 - y) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const k = this.cell
    for (let z = 0; z < N; z++) {
      const o = this.layer(z)
      box(ctx, o.x - k * 2 - 6, o.y - k * 2 - 6, k * 4 + 12, k * 4 + 12, ['#D8ECFF', '#DDF3C8', '#FFE0A8', '#FFD9E6'][z], { stroke: C.ink, line: 4, r: 12 })
      for (let c = 0; c < N * N; c++) {
        const p = this.spot(z * N * N + c)
        box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, 'rgba(255,255,255,0.6)', { r: 6 })
      }
      label(ctx, String(z + 1), o.x + (z % 2 ? 1 : -1) * (k * 2 + 4), o.y + (z < 2 ? 1 : -1) * (k * 2 + 4), 15, { fill: C.white })
    }
  }

  draw(ctx) {
    super.draw(ctx)
    const win = this.over ? rules.line(this.s) : null
    if (win) for (const i of win) {
      const p = this.spot(i)
      box(ctx, p.x - this.cell / 2 + 2, p.y - this.cell / 2 + 2, this.cell - 4, this.cell - 4, 'rgba(255,201,61,0.45)', { r: 6 })
    }
  }

  turnText() { return 'Place a piece' }
}
