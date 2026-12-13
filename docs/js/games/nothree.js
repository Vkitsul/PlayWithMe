// No Three in Line (rules in rules/nothree.js): sticks in the sand, and no three may stand in a straight line.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/nothree.js'

const { N, SIZE } = rules

export class NoThree extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get hint() { return 'Put in a stick · whoever makes three in one straight line loses, whatever the slope, whoever put them there' }

  setup() {
    this.k = Math.min(72, (this.w - 60) / N)
    this.r = 20
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 2) * this.k, y: this.midY - (Math.floor(i / N) - 2) * this.k } }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    const s = N * this.k + 18
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#F3D394', { stroke: C.ink, line: 6, r: 24 })
    for (let i = 0; i < SIZE; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 9, '#B98A4E', 0, false) }
  }

  draw(ctx) {
    super.draw(ctx)
    if (!this.s.line) return
    const ps = this.s.line.map(i => this.spot(i)).sort((a, b) => a.x - b.x || a.y - b.y)
    for (const [w, col] of [[13, C.ink], [7, C.yellow]]) seg(ctx, ps[0].x, ps[0].y, ps[2].x, ps[2].y, col, w)
  }

  played(m, pl) { if (this.s.line) this.pop('Three in line!', { size: 36, color: PLAYER_COLOR[1 - pl], hold: 0.8 }) }
  turnText() { return 'Put in a stick' }
  status() { return `${this.s.board.filter(v => v >= 0).length} sticks · three in line loses` }
}
