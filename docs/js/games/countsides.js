// Count the Sides: a lopsided shape; tap how many straight sides it has. First right answer scores; first to seven.
// (Scene from Clock Time.)

import { C } from '../draw.js'
import { ClockTime } from './clocktime.js'

export function question(random = Math.random) {
  const n = 3 + Math.floor(random() * 8), turn = random() * Math.PI * 2
  // Corners round a circle, each pushed in or out a little so the shape is no regular polygon.
  const corners = Array.from({ length: n }, (_, k) => ({ t: turn + ((k + (random() - 0.5) * 0.5) / n) * Math.PI * 2, r: 0.75 + random() * 0.25 }))
  const pool = [n + 1, n - 1, n + 2, n - 2].filter(v => v >= 3)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  while (wrong.length < 3) wrong.push(n + wrong.length + 2)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, n)
  return { n, corners, choices: choices.map(String), answer }
}

export class CountSides extends ClockTime {
  get hint() { return 'How many straight sides? · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }

  prompt(ctx, pl, a) {
    const c = this.sp(this.W / 2, 275, pl), R = 95
    ctx.beginPath()
    this.q.corners.forEach(({ t, r }, k) => ctx[k ? 'lineTo' : 'moveTo'](c.x + Math.cos(t + a) * R * r, c.y + Math.sin(t + a) * R * r))
    ctx.closePath()
    ctx.fillStyle = '#7FC8F8'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
}
