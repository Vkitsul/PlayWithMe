// Roman Numerals: a number in Roman numerals comes up; tap its value. The wrong answers are the usual slips: one off,
// ten off, or reading every letter as plus. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, box, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const LETTERS = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
const ONE = { C: 100, L: 50, X: 10, V: 5, I: 1 }

export function roman(n) {
  let out = ''
  for (const [v, l] of LETTERS) while (n >= v) (out += l), (n -= v)
  return out
}

/** The value if every letter simply adds up: the slip of reading XLIV as 66. */
export const additive = r => [...r].reduce((s, l) => s + ONE[l], 0)

export function question(random = Math.random) {
  const n = 4 + Math.floor(random() * 146), r = roman(n)
  const pool = [additive(r), n + 1, n - 1, n + 10, n - 10, n + 5, n - 5].filter((v, i, all) => v > 0 && v !== n && all.indexOf(v) === i)
  const wrong = pool.slice(0, 1).concat(pool.slice(1).sort(() => random() - 0.5)).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, n)
  return { numeral: r, choices: choices.map(String), answer }
}

export class RomanNumerals extends ClockTime {
  get hint() { return 'Read the Roman numeral and tap its value · I 1, V 5, X 10, L 50, C 100 · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  prompt(ctx, pl, a) {
    this.panel(ctx, pl, a, 130, () => {
      // Cut into a slab of marble: a light edge under every dark letter.
      box(ctx, -150, -42, 300, 92, '#D8D3CB', { stroke: C.ink, line: 4, r: 8 })
      box(ctx, -142, -34, 284, 76, '#EDE9E2', { r: 5 })
      for (const [x, y, u, v] of [[-120, -30, -96, -8], [-96, -8, -104, 14], [92, 40, 112, 12], [112, 12, 136, 4]]) seg(ctx, x, y, u, v, 'rgba(120,112,140,0.35)', 2)
      const n = this.q.numeral, size = n.length > 6 ? 44 : 58, all = Math.min(1, this.age * 2)
      ctx.globalAlpha = all
      label(ctx, n, 1.5, 7, size, { fill: '#FFFFFF', outline: null })
      label(ctx, n, 0, 4, size, { fill: '#5A4E7A', outline: null })
      ctx.globalAlpha = 1
    })
  }
}
