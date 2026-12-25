// Measure It: a ribbon lies along a ruler, but not from zero. Read where it starts and ends and tap its length.
// First right answer scores; first to seven. (Scene from Clock Time.)

import { C, box, disc, label, seg } from '../draw.js'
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
    box(ctx, 0, -42, 320, 62, 'rgba(36,33,59,0.3)', { r: 8 })
    box(ctx, 0, -48, 320, 62, '#FFD98A', { stroke: C.ink, line: 4, r: 8 })
    box(ctx, 4, 2, 312, 8, '#E9B65C', { r: 4 })
    for (const x of [-26, 26]) disc(ctx, 160 + x * 5.6, 4, 2.5, '#A5693B', 0, false)
    ctx.restore()
    for (let mm = 0; mm <= 100; mm += 5) {
      const big = mm % 10 === 0, p = this.sp(x0 + mm * px, y, pl), q = this.sp(x0 + mm * px, y + (big ? 22 : 12), pl)
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, big ? 2.5 : 1.5)
      if (big) { const t = this.sp(x0 + mm * px, y + 34, pl); label(ctx, String(mm / 10), t.x, t.y, 15, { angle: a, fill: C.ink, outline: null }) }
    }
    const { from, len } = this.q, b0 = this.sp(x0 + from * px, y - 22, pl)
    // A satin ribbon, its far end cut to a swallowtail, unrolling as the question comes up.
    ctx.save()
    ctx.translate(b0.x, b0.y)
    ctx.rotate(a)
    const L = len * px * Math.min(1, 0.2 + this.age * 2.5), shape = () => { ctx.beginPath(); for (const [x, v] of [[0, -11], [L, -11], [L - 9, 0], [L, 11], [0, 11]]) ctx.lineTo(x, v); ctx.closePath() }
    ctx.lineJoin = 'round'
    shape()
    ctx.lineWidth = 7
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fillStyle = '#E8415C'
    ctx.fill()
    ctx.clip()
    box(ctx, 0, -8, L, 5, 'rgba(255,255,255,0.45)')
    box(ctx, 0, 6, L, 5, 'rgba(90,0,30,0.25)')
    ctx.restore()
  }
}
