// Next in Line: four numbers follow a rule; tap the one that comes next. First right answer scores; first to seven.
// (Scene from Clock Time.)

import { C, box, disc, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const pick = (random, a, b) => a + Math.floor(random() * (b - a + 1))

/** Rules a row of numbers can follow; each gives five terms. */
const RULES = [
  r => { const a = pick(r, 1, 30), d = pick(r, 2, 9); return [0, 1, 2, 3, 4].map(k => a + d * k) },
  r => { const a = pick(r, 60, 99), d = pick(r, 3, 9); return [0, 1, 2, 3, 4].map(k => a - d * k) },
  r => { const a = pick(r, 1, 5), m = pick(r, 2, 3); return [0, 1, 2, 3, 4].map(k => a * m ** k) },
  r => { const a = pick(r, 1, 6); return [0, 1, 2, 3, 4].map(k => (a + k) ** 2) },
  r => { const a = pick(r, 1, 9), b = pick(r, 2, 9), c = pick(r, 1, 5); let x = a; return [0, 1, 2, 3, 4].map(k => (k ? (x += k % 2 ? b : c) : x)) },
  r => { const s = [pick(r, 1, 5), pick(r, 2, 8)]; while (s.length < 5) s.push(s.at(-1) + s.at(-2)); return s },
  r => { const a = pick(r, 2, 9), d = pick(r, 1, 4); let x = a; return [0, 1, 2, 3, 4].map(k => (k ? (x += d * k) : x)) },
]

export function question(random = Math.random) {
  const terms = RULES[Math.floor(random() * RULES.length)](random), n = terms[4], step = terms[4] - terms[3]
  const pool = [n + 1, n - 1, n + step, terms[3] + (terms[3] - terms[2]), n + 2, n - 2].filter((v, i, all) => v !== n && v > 0 && all.indexOf(v) === i)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, n)
  return { shown: terms.slice(0, 4), choices: choices.map(String), answer }
}

export class NextInLine extends ClockTime {
  get hint() { return 'Find the rule and tap the number that comes next · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }

  prompt(ctx, pl, a) {
    const row = [...this.q.shown, '?'], t = this.age, roll = 420 * Math.exp(-t * 4.5), p = this.sp(this.W / 2, 262, pl)
    // The numbers come rolling in as a train; the last wagon is still empty.
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    for (let x = -180; x < 190; x += 20) box(ctx, x, 37, 9, 12, '#8A5A34', { r: 2 })
    seg(ctx, -186, 38, 186, 38, C.ink, 7)
    seg(ctx, -186, 38, 186, 38, '#C9D0E4', 3)
    row.forEach((v, k) => {
      const x = (k - 2) * 72 + roll, hop = Math.abs(Math.sin(x * 0.12)) * Math.min(2, roll * 0.05), last = v === '?'
      if (k) seg(ctx, x - 40, 20, x - 30, 20, C.ink, 6)
      box(ctx, x - 32, -30 - hop, 64, 56, last ? C.yellow : ['#5BC0EB', '#7BD88F', '#FF9EB8', '#C9A7FF'][k], { stroke: C.ink, line: 4, r: 9 })
      box(ctx, x - 26, -24 - hop, 52, 6, 'rgba(255,255,255,0.45)', { r: 3 })
      for (const d of [-17, 17]) { disc(ctx, x + d, 28, 9, '#5B5870', 3.5, false); const q = x / 9; seg(ctx, x + d - Math.cos(q) * 5, 28 - Math.sin(q) * 5, x + d + Math.cos(q) * 5, 28 + Math.sin(q) * 5, '#D5DAE8', 2.5) }
      const s = String(v)
      label(ctx, s, x, -hop + (last ? Math.sin(this.time * 5) * 2 : 0), last ? 36 : s.length > 3 ? 23 : s.length > 2 ? 27 : 32)
    })
    ctx.restore()
  }
}
