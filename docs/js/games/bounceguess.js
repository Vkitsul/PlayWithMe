// Where Will It Bounce? A ball is about to fly off between two walls. Which of the four gates will it come to? Then you see it fly.
// (Scene from Clock Time.)

import { C, box, disc, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const GATES = ['A', 'B', 'C', 'D']
const X0 = 48, X1 = 318, Y0 = 186, Y1 = 366, R = 9

/** Where the ball is when it has gone `x` to the right: the walls fold its straight way up and down. */
export function heightAt(q, x) {
  const h = Y1 - Y0 - 2 * R, u = (((q.y + q.slope * x - Y0 - R) % (2 * h)) + 2 * h) % (2 * h)
  return Y0 + R + (u > h ? 2 * h - u : u)
}

/** A start and a slope with two to four bounces, ending well inside a gate. */
export function throwIt(random = Math.random) {
  for (;;) {
    const q = { y: Y0 + 20 + random() * (Y1 - Y0 - 40), slope: (random() < 0.5 ? -1 : 1) * (1.1 + random() * 1.5) }, end = heightAt(q, X1 - X0), g = ((end - Y0) / (Y1 - Y0)) * 4
    if (g % 1 > 0.2 && g % 1 < 0.8) return { ...q, choices: GATES, answer: Math.floor(g) }
  }
}

export class BounceGuess extends ClockTime {
  get hint() { return 'The ball bounces off both long walls · which gate does it reach? · first to seven' }

  ask() {
    this.sent = null
    return throwIt()
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  touchDown(id, x, y, pl) {
    super.touchDown(id, x, y, pl)
    if ((this.wait || this.over) && this.sent === null) this.sent = this.time
  }

  prompt(ctx, pl, a) {
    const q = this.q, at = (x, y) => this.sp(x, y, pl), c = at((X0 + X1) / 2, (Y0 + Y1) / 2), w = X1 - X0, h = Y1 - Y0
    // A felt table in a wooden frame, with a brass stud every so often along the cushions.
    box(ctx, c.x - w / 2 - 11, c.y - h / 2 - 5, w + 22, h + 22, 'rgba(10,20,40,0.4)', { r: 14 })
    box(ctx, c.x - w / 2 - 11, c.y - h / 2 - 11, w + 22, h + 22, '#A5693B', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, c.x - w / 2, c.y - h / 2, w, h, '#3E9C6C', { stroke: C.ink, line: 3.5, r: 3 })
    for (let k = 1; k < 8; k++) for (const e of [-1, 1]) disc(ctx, c.x - w / 2 + (w * k) / 8, c.y + e * (h / 2 + 6), 2, '#FFD75E', 0, false)
    if (this.live || this.over) for (let k = 0; k < 4; k++) { const p = at(X1 - 5, Y0 + (h / 4) * (k + 0.5)); box(ctx, p.x - 4, p.y - h / 8 + 3, 8, h / 4 - 6, ['#FF8A95', '#FFD75E', '#7FD67A', '#7FC4FF'][k], { r: 4 }) }
    GATES.forEach((g, k) => {
      const p = at(X1 + 25, Y0 + (h / 4) * (k + 0.5)), e = [at(X1 + 11, Y0 + (h / 4) * k), at(X1 + 40, Y0 + (h / 4) * k)]
      label(ctx, g, p.x, p.y, 24, { angle: a, fill: this.sent !== null && k === q.answer ? C.yellow : C.white })
      if (k) seg(ctx, e[0].x, e[0].y, e[1].x, e[1].y, C.ink, 3)
    })
    if (!this.live && !this.over) return
    // The way it has gone, drawn in short steps; before that only an arrow.
    const far = this.sent === null ? 0 : Math.min(w, (this.time - this.sent) * w * 1.6)
    for (let x = 0; x < far; x += 9) { const p = at(X0 + x, heightAt(q, x)); disc(ctx, p.x, p.y, 3, 'rgba(255,255,255,0.75)', 0, false) }
    if (this.sent === null) {
      const d = Math.hypot(1, q.slope), p = at(X0, q.y), n = at(X0 + 46 / d, q.y + (46 * q.slope) / d), turn = Math.atan2(n.y - p.y, n.x - p.x)
      seg(ctx, p.x, p.y, n.x, n.y, C.yellow, 5)
      for (const s of [-1, 1]) seg(ctx, n.x, n.y, n.x - Math.cos(turn + s * 0.5) * 13, n.y - Math.sin(turn + s * 0.5) * 13, C.yellow, 5)
    }
    const b = at(X0 + far, heightAt(q, far))
    disc(ctx, b.x, b.y, R, '#FF5A5A', 4)
  }
}
