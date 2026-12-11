// Time Gap: two clocks; how long is it from the first to the second? First right answer scores; first to seven.
// (Scene from Clock Time.)

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const fmt = mins => (mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`)

/** Two times on the five-minute marks, from 10 minutes to 5 hours apart, later one second. */
export function question(random = Math.random) {
  const start = 5 * Math.floor(random() * 144), gap = 5 * (2 + Math.floor(random() * 59)), end = (start + gap) % 720
  const at = t => ({ h: Math.floor(t / 60) || 12, m: t % 60 })
  const pool = [gap + 5, gap - 5, gap + 60, gap - 60, gap + 10, gap - 10, gap + 30].filter((v, i, all) => v > 0 && v !== gap && all.indexOf(v) === i)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, gap)
  return { from: at(start), to: at(end), choices: choices.map(fmt), answer }
}

export class TimeGap extends ClockTime {
  get hint() { return 'How long from the first clock to the second? · first to seven' }
  ask() { return question() }

  prompt(ctx, pl, a) {
    this.clock(ctx, pl, a, this.q.from, this.W / 2 - 92, 280, 62)
    this.clock(ctx, pl, a, this.q.to, this.W / 2 + 92, 280, 62)
    const p = this.sp(this.W / 2, 280, pl)
    label(ctx, '→', p.x, p.y, 34, { angle: a, fill: C.yellow })
  }
}
