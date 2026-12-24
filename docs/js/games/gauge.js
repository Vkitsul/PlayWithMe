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
    this.panel(ctx, pl, a, 160, () => {
      const { max, step, value } = this.q, r = 112, t = this.age
      ctx.translate(0, 64)
      // The dial sweeps from the left round over the top to the right; the needle swings up and settles.
      const at = (v, rr) => { const q = Math.PI * (1 + v / max); return [Math.cos(q) * rr, Math.sin(q) * rr] }, shown = value * (1 - Math.exp(-t * 5) * Math.cos(t * 13))
      ctx.beginPath()
      ctx.arc(0, 0, r + 6, Math.PI, 0)
      ctx.lineTo(r + 6, 12)
      ctx.lineTo(-r - 6, 12)
      ctx.closePath()
      ctx.fillStyle = '#3B4263'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const [from, to, col] of [[0, 0.5, '#7BD88F'], [0.5, 0.8, '#FFD34D'], [0.8, 1, '#FF7A6B']]) { ctx.beginPath(); ctx.arc(0, 0, r - 4, Math.PI * (1 + from), Math.PI * (1 + to)); ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.strokeStyle = col; ctx.stroke() }
      for (let v = 0; v <= max + 1e-9; v += step / 2) {
        const big = Math.abs(v / step - Math.round(v / step)) < 1e-9
        seg(ctx, ...at(v, r - 9), ...at(v, r - (big ? 24 : 16)), C.white, big ? 4 : 2.5)
        if (big) label(ctx, String(v), ...at(v, r - 38), 15)
      }
      const tip = at(Math.max(0, Math.min(max * 1.03, shown)), r - 14)
      seg(ctx, 0, 0, ...tip, C.ink, 9)
      seg(ctx, 0, 0, ...tip, '#FF5A5A', 5)
      disc(ctx, 0, 0, 11, '#E3E5EF', 4, false)
    })
  }
}
