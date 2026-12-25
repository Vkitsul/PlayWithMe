// Match Numbers: numbers laid out with matches. Which of the four takes exactly so many? (Scene from Clock Time.)

import { C, box, disc, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** The matches of each digit: top, upper left, upper right, middle, lower left, lower right, bottom. */
export const DIGITS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011']
const ENDS = [[[0, 2], [1, 2]], [[0, 1], [0, 2]], [[1, 1], [1, 2]], [[0, 1], [1, 1]], [[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0], [1, 0]]]

export const matches = n => [...`${n}`].reduce((s, d) => s + [...DIGITS[d]].filter(v => v === '1').length, 0)

export function heap(random = Math.random) {
  for (;;) {
    const all = [...new Set(Array.from({ length: 4 }, () => 10 + Math.floor(random() * 90)))], answer = Math.floor(random() * 4)
    if (all.length === 4 && all.filter(n => matches(n) === matches(all[answer])).length === 1) return { many: matches(all[answer]), choices: all.map(String), answer }
  }
}

export class MatchNumbers extends ClockTime {
  get hint() { return 'Which number takes exactly so many matches? · first to seven' }
  ask() { return heap() }

  drawStatic(ctx) { this.ground(ctx, 'western') }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 260, pl), t = this.sp(this.W / 2, 366, pl), k = 25
    // The lid of a matchbox, striking strip along one side.
    box(ctx, m.x - 158, m.y - 68, 316, 156, 'rgba(60,30,14,0.35)', { r: 14 })
    box(ctx, m.x - 158, m.y - 76, 316, 156, '#3E6FA8', { stroke: C.ink, line: 5, r: 14 })
    box(ctx, m.x - 150, m.y - 68, 300, 140, '#2F5A8C', { r: 9 })
    for (const e of [-1, 1]) box(ctx, m.x + e * 153 - 5, m.y - 72, 10, 148, '#8A5230', { r: 4 })
    if (!this.live && !this.over) return
    DIGITS.forEach((d, n) => {
      const x = this.W / 2 + ((n % 5) - 2) * 59 - k / 2, y = n < 5 ? 268 : 199;
      [...d].forEach((v, i) => {
        if (v !== '1') return
        const [p, q] = ENDS[i].map(([u, w]) => [x + u * k, y + w * k]), g = [(q[0] - p[0]) * 0.14, (q[1] - p[1]) * 0.14], s = this.sp(p[0] + g[0], p[1] + g[1], pl), e = this.sp(q[0] - g[0], q[1] - g[1], pl)
        seg(ctx, s.x, s.y + 2, e.x, e.y + 2, 'rgba(10,20,50,0.5)', 6)
        seg(ctx, s.x, s.y, e.x, e.y, '#F6DDA8', 4.5)
        disc(ctx, e.x, e.y, 4.3, '#FF5A4F', 0, false)
        disc(ctx, e.x - 1, e.y - 1.2, 1.4, 'rgba(255,255,255,0.8)', 0, false)
      })
    })
    label(ctx, `Which takes ${this.q.many} matches?`, t.x, t.y, 22, { angle: a, fill: C.yellow })
  }
}
