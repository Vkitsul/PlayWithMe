// Jaguar (rules in rules/jaguar.js): the Brazilian game of one jaguar and fourteen dogs, each player the jaguar once.

import { C, PLAYER_COLOR, blob, box, circle, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/jaguar.js'

const { SPOTS, LINES, HUNT } = rules

export class Jaguar extends TurnBoard {
  get rules() { return rules }
  get count() { return SPOTS.length }
  get hint() { return 'Jaguar: step, or jump dogs to take them · dogs: keep close and shut it in · then swap · more dogs taken wins' }

  setup() {
    this.k = Math.min((this.w - 100) / 4, (this.H - 134) / 3)
    this.r = 22
  }

  /** The hill is always on the jaguar's side. */
  spot(i) {
    const { x, y } = SPOTS[i], up = this.s.jaguar ? -1 : 1
    return { x: this.w / 2 + (x - 2) * this.k * up, y: this.midY + (y - 3) * this.k * up }
  }

  drawStatic(ctx) { this.ground(ctx, 'jungle') }

  draw(ctx) {
    const s = this.k * 6 + 64
    box(ctx, this.w / 2 - this.k * 2 - 32, this.midY - s / 2, this.k * 4 + 64, s, '#E8CF9A', { stroke: C.ink, line: 6, r: 26 })
    for (const [w, col] of [[8, C.ink], [4, '#B98850']]) for (const l of LINES) { const a = this.spot(l[0]); let p = a; for (const i of l.slice(1)) { const q = this.spot(i); seg(ctx, p.x, p.y, q.x, q.y, col, w); p = q } }
    SPOTS.forEach((_, i) => { const p = this.spot(i); disc(ctx, p.x, p.y, 6, '#C98A4B', 3, false) })
    super.draw(ctx)
  }

  piece(ctx, x, y, v, i) {
    const cat = v === this.s.jaguar, r = cat ? 26 : 18, a = this.angle(v), ears = cat ? '#F2A93B' : '#A8713F'
    for (const k of [-1, 1]) disc(ctx, x + Math.cos(a) * k * r * 0.75 + Math.sin(a) * r * 0.75, y - Math.cos(a) * r * 0.75, r * 0.38, ears, 3, false)
    blob(ctx, x, y, r, PLAYER_COLOR[v], { angle: a, blink: (this.time + i * 0.37) % 4 > 3.88 })
    // The jaguar's spots.
    if (cat) for (const [dx, dy] of [[-0.62, 0.45], [0.62, 0.45], [0, 0.72], [0, -0.72]]) { circle(ctx, x + dx * r, y + dy * r, 3.5); ctx.fillStyle = C.ink; ctx.fill() }
  }

  played(m, pl, before) {
    if (m.over !== undefined) { const p = this.spot(m.over); if (this.s.jaguar === before.jaguar) this.puff(p.x, p.y, C.white, 12, 7) }
    if (before.best === null && this.s.best) this.pop(`${this.s.best.taken} dogs taken! Now swap`, { size: 28, color: C.yellow, hold: 1.2 })
    else if (this.s.chain) this.pop('Again!', { players: [pl], size: 30, color: C.yellow, hold: 0.2 })
  }

  status(pl) {
    const s = this.s
    return `${pl === s.jaguar ? 'You are the jaguar' : 'Your dogs'} · ${s.taken} taken${s.best ? ` · ${s.best.taken} to beat` : ''} · ${HUNT - s.used} moves left`
  }
}
