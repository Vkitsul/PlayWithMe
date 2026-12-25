// Hidden Spots: a tower of dice. Walk round it and you see every side; which spots can you never see? Opposite sides of a die add up to
// seven. (Scene from Clock Time.)

import { C, circle, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]

/** A tower of two to four dice: what lies on top, and what the front and right sides show. */
export function tower(random = Math.random) {
  const many = 2 + Math.floor(random() * 3), top = 1 + Math.floor(random() * 6), die = up => {
    const f = [1, 2, 3, 4, 5, 6].filter(v => v !== up && v !== 7 - up), front = f[Math.floor(random() * 4)], r = f.filter(v => v !== front && v !== 7 - front)
    return [front, r[Math.floor(random() * 2)]]
  }
  const dice = Array.from({ length: many }, (_, k) => die(k ? 1 + Math.floor(random() * 6) : top)), right = 7 * many - top, wrong = new Set([7 * many])
  while (wrong.size < 3) { const w = right + Math.floor(random() * 9) - 4; if (w > 0 && w !== right) wrong.add(w) }
  const answer = Math.floor(random() * 4), choices = [...wrong].map(String)
  choices.splice(answer, 0, `${right}`)
  return { top, dice, choices, answer }
}

export class HiddenSpots extends ClockTime {
  get hint() { return 'Walk round the tower: which spots can you never see? · opposite sides add up to seven · first to seven' }
  ask() { return tower() }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    const { top, dice } = this.q, n = dice.length, k = Math.min(62, 172 / (n + 0.4)), X = this.W / 2 - k * 0.35, base = 176, t = this.sp(this.W / 2, 378, pl)
    // A side spanned by u and v from a corner, with its spots.
    const side = (x, y, u, v, value, fill) => {
      const at = (p, q) => this.sp(x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q, pl)
      ctx.beginPath()
      ;[[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([p, q], i) => { const s = at(p, q); ctx[i ? 'lineTo' : 'moveTo'](s.x, s.y) })
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const d of DOTS[value]) { const s = at(0.23 + (d % 3) * 0.27, 0.23 + Math.floor(d / 3) * 0.27); circle(ctx, s.x, s.y, k * 0.09); ctx.fillStyle = value === 1 ? '#E0364F' : C.ink; ctx.fill() }
    }
    const deep = [k * 0.62, k * 0.4]
    dice.forEach(([front, right], i) => {
      const y = base + (n - 1 - i) * k
      side(X - k / 2, y, [k, 0], [0, k], front, '#FFFDF4')
      side(X + k / 2, y, deep, [0, k], right, '#DCD3EA')
    })
    side(X - k / 2, base + n * k, [k, 0], deep, top, '#FFFFFF')
    label(ctx, 'How many spots are hidden?', t.x, t.y, 21, { angle: a, fill: C.yellow })
  }
}
