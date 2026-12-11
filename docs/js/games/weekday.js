// Weekday: today is one day of the week; which day is it so many days from now, or so many days ago? First right
// answer scores; first to seven. (Scene from Clock Time.)

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function question(random = Math.random) {
  const today = Math.floor(random() * 7), n = 2 + Math.floor(random() * 19), back = random() < 0.35
  const day = (((today + (back ? -n : n)) % 7) + 7) % 7
  const wrong = [1, 2, 3, 4, 5, 6].map(k => (day + k) % 7).sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, day)
  return { today, n, back, choices: choices.map(d => DAYS[d]), answer }
}

export class Weekday extends ClockTime {
  get hint() { return 'Count the days on from today, or back · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }

  prompt(ctx, pl, a) {
    const { today, n, back } = this.q, p = this.sp(this.W / 2, 300, pl), q = this.sp(this.W / 2, 250, pl)
    label(ctx, `Today is ${DAYS[today]}.`, p.x, p.y, 24, { angle: a })
    label(ctx, back ? `${n} days ago it was…` : `In ${n} days it will be…`, q.x, q.y, 24, { angle: a, fill: C.yellow })
  }
}
