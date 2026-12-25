// The Longest Rope: four ropes lie curled up on the floor. Which one is the longest when you pull it straight? (Scene from Clock Time.)

import { C, box, disc } from '../draw.js'
import { ClockTime } from './clocktime.js'
import { even, squiggle } from './drawagain.js'

export const NAMES = ['Red', 'Blue', 'Yellow', 'Green']
const COLOR = ['#FF5A5A', '#4C9BFF', '#FFC93D', '#5CC46A'], W = 160, H = 92

export const long = way => way.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - way[i].x, p.y - way[i].y), 0)

/** Four curled ropes; the longest is a tenth to a third longer than the next one. */
export function ropes(random = Math.random) {
  for (;;) {
    const all = NAMES.map(() => even(squiggle(2 + Math.floor(random() * 4), { x: -60, y: -30, w: 120, h: 60 }, random), 60)), by = all.map((w, i) => [long(w), i]).sort((a, b) => b[0] - a[0]), more = by[0][0] / by[1][0]
    if (more > 1.1 && more < 1.35 && by[3][0] > by[0][0] * 0.45) return { all, choices: NAMES, answer: by[0][1] }
  }
}

export class LongestRope extends ClockTime {
  get hint() { return 'Which rope would be the longest if you pulled them straight? · first to seven' }
  ask() { return ropes() }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    this.q.all.forEach((way, k) => {
      const X = this.W / 2 + (k % 2 ? 1 : -1) * (W / 2 + 5), Y = k < 2 ? 326 : 226, m = this.sp(X, Y, pl)
      box(ctx, m.x - W / 2, m.y - H / 2, W, H, this.wait && k === this.q.answer ? '#FFF3B8' : '#FFFDF4', { stroke: C.ink, line: 4, r: 14 })
      // Ink, then the rope, then its twist as slanting light dashes; a knot at either end.
      for (const [w, col, twist] of [[13, C.ink], [8.5, COLOR[k]], [8.5, 'rgba(255,255,255,0.45)', 1]]) {
        ctx.setLineDash(twist ? [2.5, 6] : [])
        ctx.beginPath()
        way.forEach((q, i) => { const p = this.sp(X + q.x, Y + q.y, pl); ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y) })
        ctx.lineCap = twist ? 'butt' : 'round'
        ctx.lineJoin = 'round'
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      ctx.setLineDash([])
      for (const q of [way[0], way.at(-1)]) { const p = this.sp(X + q.x, Y + q.y, pl); disc(ctx, p.x, p.y, 7.5, COLOR[k], 3, false) }
    })
  }
}
