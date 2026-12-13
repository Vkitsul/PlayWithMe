// Tapal Empat (rules in rules/tapalempat.js): two in a row take the one beside them, on sixteen points.

import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/tapalempat.js'

const { N } = rules

export class TapalEmpat extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Step to a point next door · two of yours side by side take a single enemy right beside them · one man left has lost' }

  setup() {
    this.k = Math.min(96, (this.w - 90) / (N - 1))
    this.r = 27
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 1.5) * this.k, y: this.midY - (Math.floor(i / N) - 1.5) * this.k } }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    const s = this.k * (N - 1) + 80
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#C98A4B', { stroke: C.ink, line: 6, r: 26 })
    for (const [w, col] of [[10, C.ink], [4.5, '#FFE9C2']]) for (let k = 0; k < N; k++) for (const [a, b] of [[k * N, k * N + N - 1], [k, N * (N - 1) + k]]) { const p = this.spot(a), q = this.spot(b); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
    for (let i = 0; i < N * N; i++) { const p = this.spot(i); disc(ctx, p.x, p.y, 10, C.ink, 0, false) }
  }

  played(m, pl) { for (const i of this.s.taken) { const p = this.spot(i); this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 15, 8); this.pop('Taken!', { players: [pl], size: 30, color: C.yellow, hold: 0.2 }) } }

  status(pl) { return `Men: you ${rules.count(this.s, pl)} · them ${rules.count(this.s, 1 - pl)}` }
}
