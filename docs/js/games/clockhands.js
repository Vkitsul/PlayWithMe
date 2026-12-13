// Clock Hands: the two hands of a clock make an angle. How many degrees is it? Remember that the short hand moves on as well. (Scene from
// Clock Time.)

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** The smaller angle between the hands at h:m. */
export const between = (h, m) => { const d = Math.abs(30 * (h % 12) + m / 2 - 6 * m) % 360; return Math.min(d, 360 - d) }

export function hands(random = Math.random) {
  for (;;) {
    const h = 1 + Math.floor(random() * 12), m = [0, 0, 20, 30, 30, 40][Math.floor(random() * 6)], right = between(h, m)
    if (right < 10) continue
    // As if the short hand stood still on its hour.
    const still = between(h, 0) && Math.min(Math.abs(30 * (h % 12) - 6 * m), 360 - Math.abs(30 * (h % 12) - 6 * m))
    const wrong = [...new Set([still, right + 30, right - 30, right + 15, right - 15, right + 60])].filter(v => v > 0 && v <= 180 && v !== right), answer = Math.floor(random() * 4)
    const choices = [...(wrong[0] === still ? [still] : []), ...wrong.filter(v => v !== still).sort(() => random() - 0.5)].slice(0, 3).sort(() => random() - 0.5).map(v => `${v}°`)
    if (choices.length < 3) continue
    choices.splice(answer, 0, `${right}°`)
    return { time: { h, m }, choices, answer }
  }
}

export class ClockHands extends ClockTime {
  get hint() { return 'What is the angle between the hands? · one hour is 30° · first to seven' }
  ask() { return hands() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    const { h, m } = this.q.time, t = this.sp(this.W / 2, 372, pl)
    this.clock(ctx, pl, a, { h, m }, this.W / 2, 268, 78)
    label(ctx, 'Angle between the hands?', t.x, t.y, 21, { angle: a, fill: C.yellow })
  }
}
