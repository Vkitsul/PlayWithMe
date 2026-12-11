// Biggest Sum: four little sums; tap the one that comes to the most. The totals are close, so add them up. First
// right answer scores; first to seven. (Scene from Clock Time.)

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export function question(random = Math.random) {
  const top = 20 + Math.floor(random() * 60), seen = new Set()
  const sums = []
  // One sum makes `top`; three others make a little less, each a different total.
  for (const total of [top, ...[1, 2, 3, 4, 5, 6].sort(() => random() - 0.5).slice(0, 3).map(d => top - d)]) {
    let a
    do a = 2 + Math.floor(random() * (total - 3))
    while (seen.has(a))
    seen.add(a)
    sums.push({ text: `${a} + ${total - a}`, total })
  }
  const right = sums.shift(), answer = Math.floor(random() * 4)
  sums.splice(answer, 0, right)
  return { choices: sums.map(s => s.text), totals: sums.map(s => s.total), answer }
}

export class BiggestSum extends ClockTime {
  get hint() { return 'Tap the sum that comes to the most · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  prompt(ctx, pl, a) {
    const p = this.sp(this.W / 2, 280, pl)
    label(ctx, 'Which is the biggest?', p.x, p.y, 28, { angle: a, fill: C.yellow })
  }
}
