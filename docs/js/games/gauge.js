// Read the Gauge: a dial with its own scale; read where the needle points. The marks are not always tens, so check
// the numbers first. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, label, seg, disc } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** Scales: the top value and the step between numbered marks; each step has one unnumbered mark halfway. */
const SCALES = [[50, 10], [100, 20], [100, 25], [200, 40], [200, 50], [500, 100], [60, 10]]

export function question(random = Math.random) {
  const [max, step] = SCALES[Math.floor(random() * SCALES.length)], half = step / 2
  const value = half * (1 + Math.floor(random() * ((2 * max) / step - 1)))
  const pool = [value + half, value - half, value + step, value - step, value + 2 * half + half].filter((v, i, all) => v >= 0 && v <= max && v !== value && all.indexOf(v) === i)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  while (wrong.length < 3) wrong.push(value + half * (wrong.length + 3))
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, value)
  return { max, step, value, choices: choices.map(String), answer }
}

export class Gauge extends ClockTime {
  get hint() { return 'Read the needle: check what each mark is worth first · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }

  prompt(ctx, pl, a) {
    const { max, step, value } = this.q, cx = this.W / 2, cy = 230, r = 120
    // The dial sweeps from the player's left round over the top to their right.
    const at = (v, rr) => { const t = Math.PI * (1 - v / max); return this.sp(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, pl) }
    const c = this.sp(cx, cy, pl)
    for (let v = 0; v <= max + 1e-9; v += step / 2) {
      const big = Math.abs(v / step - Math.round(v / step)) < 1e-9, p0 = at(v, r), p1 = at(v, r - (big ? 18 : 10))
      seg(ctx, p0.x, p0.y, p1.x, p1.y, C.white, big ? 4 : 2)
      if (big) { const t = at(v, r + 18); label(ctx, String(v), t.x, t.y, 14, { angle: a }) }
    }
    const tip = at(value, r - 22)
    seg(ctx, c.x, c.y, tip.x, tip.y, '#E0364F', 6)
    disc(ctx, c.x, c.y, 9, C.ink, 0, false)
  }
}
