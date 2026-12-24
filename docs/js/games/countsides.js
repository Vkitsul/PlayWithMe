// Count the Sides: a lopsided shape; tap how many straight sides it has. First right answer scores; first to seven.
// (Scene from Clock Time.)

import { C, disc } from '../draw.js'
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
    this.panel(ctx, pl, a, 160, () => {
      // Cut out of paper: it turns into place, with a shadow under it and a pin through the middle.
      const t = this.age, R = 72, turn = Math.exp(-t * 5) * 1.6
      ctx.translate(0, 7)
      ctx.rotate(turn)
      const shape = (dx, dy) => { ctx.beginPath(); this.q.corners.forEach(({ t, r }) => ctx.lineTo(Math.cos(t) * R * r + dx, Math.sin(t) * R * r + dy)); ctx.closePath() }
      ctx.lineJoin = 'round'
      shape(5, 7)
      ctx.fillStyle = 'rgba(36,33,59,0.2)'
      ctx.fill()
      shape(0, 0)
      ctx.fillStyle = ['#7FC8F8', '#FF9EB8', '#9BE0A8', '#FFC96B', '#C9A7FF'][this.qn % 5]
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      disc(ctx, 0, 0, 6, '#FF5A6B', 3, false)
      disc(ctx, -2, -2, 1.6, C.white, 0, false)
    })
  }
}
