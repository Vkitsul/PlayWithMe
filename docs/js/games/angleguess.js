// Angle Guess: two arms meet at a corner. Tap how many degrees the angle is; the choices are 15 degrees apart, so
// look closely. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, disc, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

export function question(random = Math.random) {
  const deg = 15 * (1 + Math.floor(random() * 11)), turn = random() * 360
  const pool = [-45, -30, -15, 15, 30, 45].map(k => deg + k).filter(v => v > 0 && v < 180)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, deg)
  return { deg, turn, choices: choices.map(v => `${v}°`), answer }
}

export class AngleGuess extends ClockTime {
  get hint() { return 'How many degrees is the angle? A square corner is 90 · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }

  prompt(ctx, pl, a) {
    this.panel(ctx, pl, a, 148, () => {
      // Two wooden rulers on a hinge: they open up to the angle.
      const { deg, turn } = this.q, r = 78, t = this.age, t0 = (turn * Math.PI) / 180, open = (deg * Math.PI) / 180 * (1 - Math.exp(-t * 6) * Math.cos(t * 9)), t1 = t0 + open
      // Shifted so that the opening, not the hinge, sits in the middle of the card.
      const mid = t0 + (deg * Math.PI) / 360
      ctx.translate(-Math.cos(mid) * r * 0.5, 7 - Math.sin(mid) * r * 0.5)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, 40, t0, t1)
      ctx.closePath()
      ctx.fillStyle = 'rgba(255,201,61,0.75)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, 40, t0, t1)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#D98A1E'
      ctx.stroke()
      for (const q of [t0, t1]) {
        const c = Math.cos(q), s = Math.sin(q)
        seg(ctx, 0, 0, c * r, s * r, C.ink, 13)
        seg(ctx, 0, 0, c * r, s * r, '#F2C46D', 7)
        for (let d = 20; d < r; d += 9) seg(ctx, c * d, s * d, c * d - s * 3, s * d + c * 3, '#8A5A34', 1.6)
      }
      disc(ctx, 0, 0, 8, '#E3E5EF', 3.5, false)
    })
  }
}
