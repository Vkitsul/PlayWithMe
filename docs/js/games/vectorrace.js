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
    // Red and white kerbs round the tarmac and round the grass in the middle.
    const kerb = (x, y, w, h, r) => { for (const [col, dash] of [[C.white, []], ['#F2526B', [11, 11]]]) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.setLineDash(dash); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]) } }
    kerb(a.x - k * 0.5 + 5, a.y - k * 0.5 + 5, b.x - a.x + k - 10, b.y - a.y + k - 10, 14)
    const gx = i0.x + 4, gy = i0.y + 4, gw = i1.x - i0.x - 8, gh = i1.y - i0.y - 8
    box(ctx, gx, gy, gw, gh, '#7CC46B', { stroke: C.ink, line: 9, r: 16 })
    kerb(gx, gy, gw, gh, 16)
    ctx.beginPath()
    ctx.ellipse(gx + gw * 0.5, gy + gh * 0.55, gw * 0.27, gh * 0.18, 0.3, 0, Math.PI * 2)
    ctx.fillStyle = '#6CC6EA'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const [u, v, r] of [[0.24, 0.17, 0.13], [0.74, 0.22, 0.16], [0.24, 0.86, 0.15], [0.78, 0.84, 0.12]]) { disc(ctx, gx + gw * u, gy + gh * v, gw * r, '#4FA35A', 3.5); disc(ctx, gx + gw * (u - 0.03), gy + gh * v - gw * 0.04, gw * r * 0.5, '#7BCB74', 0, false) }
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
        // Tire marks, with a line in the car's color between them.
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / d) * this.r * 0.42, ny = ((b.x - a.x) / d) * this.r * 0.42
        for (const s of [-1, 1]) seg(ctx, a.x + nx * s, a.y + ny * s, b.x + nx * s, b.y + ny * s, 'rgba(24,22,40,0.4)', 3)
        ctx.globalAlpha = 0.5
        seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 2.5)
        ctx.globalAlpha = 1
      }
    })
    super.draw(ctx)
  }

  /** A little racing car, nose toward where it is heading. */
  piece(ctx, x, y, v) {
    const pl = v.pl ?? v, { trail } = this.s.cars[pl], n = trail.length, from = n > 1 ? this.spot(trail[n - 2]) : null, to = this.spot(trail[n - 1]), r = this.r
    const goal = from && (from.x !== to.x || from.y !== to.y) ? Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2 : 0
    this.head ??= [0, 0]
    this.head[pl] += Math.atan2(Math.sin(goal - this.head[pl]), Math.cos(goal - this.head[pl])) * 0.25
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.head[pl])
    for (const [u, w] of [[-1, -0.75], [1, -0.75], [-1, 0.7], [1, 0.7]]) box(ctx, u * r * 0.72 - r * 0.2, w * r - r * 0.3, r * 0.4, r * 0.6, C.ink, { r: r * 0.12 })
    box(ctx, -r * 0.62, -r * 1.25, r * 1.24, r * 2.45, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: r * 0.5 })
    box(ctx, -r * 0.13, -r * 1.15, r * 0.26, r * 2.2, 'rgba(255,255,255,0.75)', { r: 2 })
    box(ctx, -r * 0.85, r * 0.95, r * 1.7, r * 0.34, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 3 })
    disc(ctx, 0, r * 0.1, r * 0.38, C.white, 2.5, false)
    box(ctx, -r * 0.24, -r * 0.16, r * 0.48, r * 0.2, C.ink, { r: 2 })
    ctx.restore()
  }

  turnText() { return 'Pick your next dot' }
  status(pl) { return `${Math.max(0, Math.round((this.s.cars[pl].lap / (2 * Math.PI)) * 100))}% of the lap` }
}
