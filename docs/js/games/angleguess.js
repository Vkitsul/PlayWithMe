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
    const { deg, turn } = this.q, c = this.sp(this.W / 2, 270, pl), r = 95
    const t0 = a + (turn * Math.PI) / 180, t1 = t0 + (deg * Math.PI) / 180
    ctx.beginPath()
    ctx.moveTo(c.x, c.y)
    ctx.arc(c.x, c.y, 30, t0, t1)
    ctx.closePath()
    ctx.fillStyle = 'rgba(255,201,61,0.6)'
    ctx.fill()
    for (const t of [t0, t1]) seg(ctx, c.x, c.y, c.x + Math.cos(t) * r, c.y + Math.sin(t) * r, C.white, 7)
    disc(ctx, c.x, c.y, 6, C.ink, 0, false)
  }
}
