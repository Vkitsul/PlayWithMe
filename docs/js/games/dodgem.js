// Dodgem (rules in rules/dodgem.js): drive your three cars off the far side, but leave the other player a move.

import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/dodgem.js'

const { N, EXIT } = rules

export class Dodgem extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N + 2 }
  get hint() { return 'Blue drives up, Red drives right · get all three cars off first · never leave them stuck' }

  setup() {
    this.g = Math.min(76, (this.W - 110) / N, (this.field.h - 320) / N)
    this.r = this.g * 0.36
    this.ox = this.w / 2 - this.g * 0.45
  }

  spot(i) {
    const g = this.g
    if (i === EXIT[0]) return { x: this.ox, y: this.midY - g * 2.75 }
    if (i === EXIT[1]) return { x: this.ox + g * 2.75, y: this.midY }
    return { x: this.ox + ((i % N) - 1.5) * g, y: this.midY + (1.5 - Math.floor(i / N)) * g }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    const g = this.g, x = this.ox - 2 * g, y = this.midY - 2 * g
    box(ctx, x - 8, y - 8, 4 * g + 16, 4 * g + 16, '#4A4766', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - g / 2 + 3, p.y - g / 2 + 3, g - 6, g - 6, (i + Math.floor(i / N)) % 2 ? '#6B6890' : '#5C5980', { r: 8 })
    }
    // Each player's way out, in their color.
    box(ctx, x, y - g * 1.2, 4 * g, g, PLAYER_COLOR[0] + '66', { stroke: C.ink, line: 3, r: 12 })
    box(ctx, x + 4 * g + 6, y, g * 0.95, 4 * g, PLAYER_COLOR[1] + '66', { stroke: C.ink, line: 3, r: 12 })
    label(ctx, '↑', this.ox, y - g * 0.7, g * 0.7, { fill: C.white })
    label(ctx, '→', x + 4 * g + 6 + g * 0.47, this.midY, g * 0.7, { fill: C.white })
  }

  status(pl) { return `${this.s.off[pl]} of ${rules.CARS} cars out` }
}
