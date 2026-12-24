// Fraction Pie: a pie cut in equal slices with some of them filled. Tap the fraction that is filled; none of the
// wrong ones is worth the same. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, disc } from '../draw.js'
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
    const { n, d } = this.q, p = this.sp(this.W / 2, 268, pl), t = this.age
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    // A plate, and the slices of pie that are left dropped onto it one after the other.
    disc(ctx, 0, 0, 92, '#EAF2F7', 4)
    disc(ctx, 0, 0, 78, '#FFFDF7', 0, false)
    for (let k = 0; k < d; k++) {
      const t0 = -Math.PI / 2 + (k / d) * Math.PI * 2, t1 = t0 + (Math.PI * 2) / d, on = k < n, u = on ? Math.min(1, Math.max(0, (t - k * 0.05) / 0.18)) : 1
      if (!u) continue
      ctx.save()
      if (on) ctx.scale(1.25 - 0.25 * u, 1.25 - 0.25 * u)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, 80, t0, t1)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.lineWidth = on ? 4 : 2.5
      ctx.strokeStyle = on ? C.ink : 'rgba(36,33,59,0.35)'
      if (on) {
        ctx.fillStyle = '#E0506A'
        ctx.fill()
        ctx.save()
        ctx.clip()
        // The crust along the rim and berries in the filling.
        ctx.beginPath()
        ctx.arc(0, 0, 75, t0, t1)
        ctx.lineWidth = 16
        ctx.strokeStyle = '#E9B468'
        ctx.stroke()
        for (let q = 0; q < 5; q++) { const v = t0 + (t1 - t0) * (0.2 + ((q * 0.37) % 0.65)), w = 22 + ((q * 19) % 40); disc(ctx, Math.cos(v) * w, Math.sin(v) * w, 5, '#B8324F', 0, false); disc(ctx, Math.cos(v) * w - 1.5, Math.sin(v) * w - 1.5, 1.5, 'rgba(255,255,255,0.7)', 0, false) }
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.arc(0, 0, 80, t0, t1)
        ctx.closePath()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
      }
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
}
