// Vector Race (rules in rules/vectorrace.js): keep your speed, change it by one step a turn, go round the infield.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/vectorrace.js'

const { COLS, ROWS, point, onTrack } = rules

export class VectorRace extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get step() { return 0.3 }
  get hint() { return 'Tap a dot to move: your car keeps its speed and changes it one step a turn · round the infield, up the left first' }

  setup() {
    this.cell = Math.min((this.W - 20) / (COLS - 1), (this.field.h - 230) / (ROWS - 1), 40)
    this.r = this.cell * 0.42
  }

  get reach() { return this.cell * 0.55 }

  spot(i) {
    const { x, y } = point(i)
    return { x: this.w / 2 + (x - (COLS - 1) / 2) * this.cell, y: this.midY + (y - (ROWS - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    const k = this.cell, a = this.spot(0), b = this.spot(COLS * ROWS - 1)
    box(ctx, a.x - k * 0.5, a.y - k * 0.5, b.x - a.x + k, b.y - a.y + k, '#5C6370', { stroke: C.ink, line: 4, r: 18 })
    const i0 = this.spot(rules.index(3, 4)), i1 = this.spot(rules.index(7, 10))
    box(ctx, i0.x + 4, i0.y + 4, i1.x - i0.x - 8, i1.y - i0.y - 8, '#7CC46B', { stroke: C.ink, line: 4, r: 12 })
    for (let i = 0; i < COLS * ROWS; i++) if (onTrack(i)) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, 2, 'rgba(255,255,255,0.5)', 0)
    }
    // Start line across the left straight, with an arrow pointing up.
    const s0 = this.spot(rules.index(0, 7)), s1 = this.spot(rules.index(3, 7))
    for (let k2 = 0; k2 < 6; k2++) box(ctx, s0.x + ((s1.x - s0.x) * k2) / 6, s0.y + 4, (s1.x - s0.x) / 12, 6, k2 % 2 ? C.ink : C.white)
  }

  /** Cars as blobs, with their trails drawn underneath. */
  draw(ctx) {
    this.s.cars.forEach((c, pl) => {
      for (let k = 1; k < c.trail.length; k++) {
        const a = this.spot(c.trail[k - 1]), b = this.spot(c.trail[k])
        seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 3)
      }
    })
    super.draw(ctx)
  }

  turnText() { return 'Pick your next dot' }
  status(pl) { return `${Math.max(0, Math.round((this.s.cars[pl].lap / (2 * Math.PI)) * 100))}% of the lap` }
}
