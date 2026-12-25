// Oware (rules in rules/oware.js): sow your seeds round the board; make 2 or 3 on their side to take them.

import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/oware.js'

const { WIN } = rules

export class Oware extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.PITS }
  get slides() { return false }
  get reach() { return this.r * 1.3 }
  get hint() { return 'Tap one of your pits to sow its seeds round the board · end on 2 or 3 in their pit to take them · 25 wins' }

  setup() {
    this.pit = Math.min((this.W - 20) / 6, 64)
    this.r = this.pit * 0.46
  }

  /** Each player's six pits run left to right along their own side; sowing goes round anticlockwise. */
  spot(i) {
    const k = i % 6, mine = i < 6
    return { x: this.w / 2 + ((mine ? k : 5 - k) - 2.5) * this.pit, y: this.midY + (mine ? 1 : -1) * this.pit * 0.7 }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const s = this.pit
    this.plank(ctx, 6 * s + 24, 2.9 * s)
    for (let i = 0; i < 12; i++) {
      const p = this.spot(i)
      // A bowl cut into the wood: dark at the back, lit along the near edge.
      disc(ctx, p.x, p.y, this.r, '#6B3A1C', 3.5, false)
      disc(ctx, p.x, p.y + 4, this.r * 0.84, '#8A5230', 0, false)
    }
  }

  /** The carved board, with its grain and a groove down the middle. */
  plank(ctx, w, h) {
    const x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x, y + 9, w, h, 'rgba(60,30,14,0.35)', { r: 30 })
    box(ctx, x, y, w, h, '#B9703A', { stroke: C.ink, line: 5, r: 30 })
    for (let k = 1; k < 9; k++) { const v = y + (k * h) / 9; ctx.beginPath(); ctx.moveTo(x + 12, v); ctx.quadraticCurveTo(this.w / 2, v + Math.sin(k * 2.3) * 9, x + w - 12, v); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,45,18,0.35)'; ctx.stroke() }
    seg(ctx, x + 18, this.midY, x + w - 18, this.midY, 'rgba(70,34,14,0.7)', 4)
  }

  seed(ctx, x, y, r, k) {
    disc(ctx, x, y, r, ['#F2D9AE', '#E9B872', '#FFE9C4', '#D99A6B'][k % 4], 2, false)
    disc(ctx, x - r * 0.3, y - r * 0.35, r * 0.24, 'rgba(255,255,255,0.85)', 0, false)
  }

  /** The pits a move drops its seeds in, one after another. */
  path(from, n) {
    const out = []
    for (let i = from; out.length < n;) if ((i = (i + 1) % rules.PITS) !== from) out.push(i)
    return out
  }

  /** Seeds of the last move that have not reached pit i yet. */
  coming(i) { return (this.hops ?? []).filter(h => h.i === i && this.time < h.t + 0.24).length }

  resting(ctx, x, y, v, i) { this.piece(ctx, x, y, v, i) }

  draw(ctx) {
    super.draw(ctx)
    this.hops = (this.hops ?? []).filter(h => this.time < h.t + 0.24)
    for (const [k, h] of this.hops.entries()) {
      const u = Math.max(0, (this.time - h.t) / 0.24), a = this.spot(h.from), b = this.spot(h.i)
      this.seed(ctx, a.x + (b.x - a.x) * u + (u ? 0 : Math.cos(k * 2.4) * this.r * 0.4), a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 34 + (u ? 0 : Math.sin(k * 2.4) * this.r * 0.4), 7, k)
    }
  }

  piece(ctx, x, y, v, i) {
    // A few seeds to show the heap, and the count.
    v = Math.max(0, v - this.coming(i))
    for (let k = 0; k < Math.min(v, 12); k++) {
      const a = k * 2.4 + i, d = this.r * 0.2 * Math.sqrt(k * 1.4 + (v > 1 ? 1 : 0))
      this.seed(ctx, x + Math.cos(a) * d, y + 2 + Math.sin(a) * d, 7, k + i)
    }
    if (v) label(ctx, String(v), x, y, 20, { angle: this.angle(i < 6 ? 0 : 1) })
  }

  played(m, pl, before) {
    // Handed out one by one along the way.
    const way = this.path(m.to, before.board[m.to]), gap = Math.min(0.08, 0.9 / way.length)
    this.hops = way.map((i, k) => ({ from: m.to, i, t: this.time + k * gap }))
    const got = this.s.store[pl] - before.store[pl]
    if (got) this.pop(`+${got}`, { players: [0, 1], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  turnText() { return 'Sow a pit' }
  status(pl) { return `Taken: you ${this.s.store[pl]} · them ${this.s.store[1 - pl]} · ${WIN} wins` }
}
