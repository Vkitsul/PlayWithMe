// Elbow Room (rules in rules/elbowroom.js): picnic blankets, and never two side by side.

import { C, PLAYER_COLOR, box, blob, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/elbowroom.js'

const { N, SIZE } = rules

export class ElbowRoom extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get hint() { return 'Spread a blanket on any free square, never right beside another one · whoever finds no more room loses' }

  setup() {
    this.k = Math.min(59, (this.w - 34) / N)
    this.r = 19
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.k, y: this.midY - (Math.floor(i / N) - (N - 1) / 2) * this.k } }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    const s = N * this.k + 14
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#5E9E4B', { stroke: C.ink, line: 6, r: 16 })
  }

  piece(ctx, x, y, v, i) {
    const h = this.k / 2 - 5
    box(ctx, x - h, y - h, 2 * h, 2 * h, v ? '#FFC2CB' : '#BFDDFF', { stroke: C.ink, line: 3.5, r: 8 })
    for (const d of [-h / 2, h / 2]) { box(ctx, x + d - 3, y - h + 3, 6, 2 * h - 6, 'rgba(255,255,255,0.65)'); box(ctx, x - h + 3, y + d - 3, 2 * h - 6, 6, 'rgba(255,255,255,0.65)') }
    blob(ctx, x, y, this.r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
  }

  draw(ctx) {
    const free = new Set(rules.moves(this.s).map(m => m.to)), h = this.k / 2 - 2
    for (let i = 0; i < SIZE; i++) {
      const p = this.spot(i)
      // Squares without room any more lie in the shade.
      box(ctx, p.x - h, p.y - h, 2 * h, 2 * h, free.has(i) ? '#A9DE87' : '#7FB868', { r: 8 })
      if (this.s.bush.has(i)) for (const [dx, dy, r] of [[-10, 6, 13], [10, 7, 13], [0, -7, 16]]) disc(ctx, p.x + dx, p.y + dy, r, '#3C8A49', 3.5)
    }
    super.draw(ctx)
  }

  turnText() { return 'Find a place' }
  status() { return `${rules.moves(this.s).length} places left` }
}
