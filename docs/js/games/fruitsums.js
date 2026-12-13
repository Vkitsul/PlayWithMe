// Fruit Sums: every fruit stands for a number. Work them out line by line, then answer the last one. (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const ART = ['🍎', '🍌', '🍒', '🍇', '🍋', '🍓', '🍐', '🍍']

/** Three fruits, two or three lines that give them away one after the other, and a sum to answer. */
export function fruits(random = Math.random) {
  const d = k => Math.floor(random() * k), [a, b, c] = [2 + d(8), 1 + d(9), 1 + d(9)], art = [...ART].sort(() => random() - 0.5).slice(0, 3)
  const lines = [[[0, 0], '+', 2 * a], random() < 0.6 || a <= b ? [[0, 1], '+', a + b] : [[0, 1], '−', a - b], random() < 0.6 || b <= c ? [[1, 2], '+', b + c] : [[1, 2], '−', b - c]]
  const ask = [[[0, 2], a + c], [[0, 1, 2], a + b + c], [[2, 2, 0], 2 * c + a], [[2], c]][d(4)], right = ask[1], wrong = new Set()
  while (wrong.size < 3) { const w = right + d(9) - 4; if (w > 0 && w !== right) wrong.add(w) }
  const answer = d(4), choices = [...wrong].map(String)
  choices.splice(answer, 0, `${right}`)
  return { n: [a, b, c], art, lines, ask: ask[0], choices, answer }
}

export class FruitSums extends ClockTime {
  get hint() { return 'What is each fruit worth? Then answer the last line · first to seven' }
  ask() { return fruits() }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 272, pl)
    box(ctx, m.x - 130, m.y - 98, 260, 196, '#FFF6DF', { stroke: C.ink, line: 5, r: 18 })
    if (!this.live && !this.over) return
    const { art, lines, ask } = this.q, row = (parts, y) => parts.forEach((t, k) => { const p = this.sp(this.W / 2 + (k - (parts.length - 1) / 2) * 36, y, pl); label(ctx, t, p.x, p.y, 27, { angle: a, fill: C.ink, outline: null }) })
    lines.forEach(([f, sign, n], k) => row([art[f[0]], sign, art[f[1]], '=', `${n}`], 344 - k * 44))
    row([...ask.flatMap((f, k) => (k ? ['+', art[f]] : [art[f]])), '=', '?'], 206)
  }
}
