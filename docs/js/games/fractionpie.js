// Fraction Pie: a pie cut in equal slices with some of them filled. Tap the fraction that is filled; none of the
// wrong ones is worth the same. First right answer scores; first to seven. (Scene from Clock Time.)

import { C } from '../draw.js'
import { ClockTime } from './clocktime.js'

const SLICES = [2, 3, 4, 5, 6, 8, 10, 12]

export function question(random = Math.random) {
  const d = SLICES[Math.floor(random() * SLICES.length)], n = 1 + Math.floor(random() * (d - 1))
  const pool = [[d - n, d], [n, d + 1], [n, d - 1], [n + 1, d], [n - 1, d], [n + 1, d + 1], [n, d + 2], [d, n]]
    .filter(([a, b]) => a > 0 && b > 1 && a < b && a * d !== n * b)
    .map(([a, b]) => `${a}/${b}`)
    .filter((v, i, all) => all.indexOf(v) === i)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, `${n}/${d}`)
  return { n, d, choices, answer }
}

export class FractionPie extends ClockTime {
  get hint() { return 'How much of the pie is filled? · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  prompt(ctx, pl, a) {
    const { n, d } = this.q, c = this.sp(this.W / 2, 275, pl), r = 82
    for (let k = 0; k < d; k++) {
      const t0 = a - Math.PI / 2 + (k / d) * Math.PI * 2, t1 = t0 + Math.PI * 2 / d
      ctx.beginPath()
      ctx.moveTo(c.x, c.y)
      ctx.arc(c.x, c.y, r, t0, t1)
      ctx.closePath()
      ctx.fillStyle = k < n ? '#E9A23B' : '#FFF4DE'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }
}
