// Measure It: a ribbon lies along a ruler, but not from zero. Read where it starts and ends and tap its length.
// First right answer scores; first to seven. (Scene from Clock Time.)

import { C, box, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const fmt = mm => (mm % 10 ? (mm / 10).toFixed(1) : String(mm / 10)) + ' cm'

export function question(random = Math.random) {
  const from = 5 * Math.floor(random() * 8), len = 15 + 5 * Math.floor(random() * 10)
  const pool = [len + from, len + 5, len - 5, len + 10, len - 10, from + len + 5].filter(v => v > 0 && v !== len)
  const wrong = pool.filter((v, i) => pool.indexOf(v) === i).sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, len)
  return { from, len, choices: choices.map(fmt), answer }
}

export class MeasureIt extends ClockTime {
  get hint() { return 'How long is the ribbon? It doesn’t start at zero · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }

  prompt(ctx, pl, a) {
    // Ten centimetres of ruler, 30 px each.
    const x0 = this.W / 2 - 150, y = 250, px = 3
    const r0 = this.sp(x0 - 10, y, pl)
    ctx.save()
    ctx.translate(r0.x, r0.y)
    ctx.rotate(a)
    box(ctx, 0, -40, 320, 50, '#FFE48A', { stroke: C.ink, line: 3.5, r: 6 })
    ctx.restore()
    for (let mm = 0; mm <= 100; mm += 5) {
      const big = mm % 10 === 0, p = this.sp(x0 + mm * px, y, pl), q = this.sp(x0 + mm * px, y + (big ? 18 : 10), pl)
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, big ? 2.5 : 1.5)
      if (big) { const t = this.sp(x0 + mm * px, y + 28, pl); label(ctx, String(mm / 10), t.x, t.y, 12, { angle: a, fill: C.ink, outline: null }) }
    }
    const { from, len } = this.q, b0 = this.sp(x0 + from * px, y - 22, pl), b1 = this.sp(x0 + (from + len) * px, y - 22, pl)
    seg(ctx, b0.x, b0.y, b1.x, b1.y, '#E0364F', 12)
  }
}
