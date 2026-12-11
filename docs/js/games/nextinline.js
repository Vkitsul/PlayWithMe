// Next in Line: four numbers follow a rule; tap the one that comes next. First right answer scores; first to seven.
// (Scene from Clock Time.)

import { C, label } from '../draw.js'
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
    const row = [...this.q.shown, '?']
    row.forEach((v, k) => {
      const p = this.sp(this.W / 2 + (k - 2) * 74, 270, pl)
      label(ctx, String(v), p.x, p.y, String(v).length > 3 ? 24 : 32, { angle: a, fill: v === '?' ? C.yellow : C.white })
    })
  }
}
