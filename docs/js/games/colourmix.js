// Colour Mix: two pots of paint are poured together; tap the colour they make. First to seven. (Scene from Clock
// Time.)

import { C, disc, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const PAINT = { Red: '#E8323C', Yellow: '#FFD23F', Blue: '#2F6FE0', White: '#FFFFFF', Black: '#222222', Green: '#37B26C' }

/** [first, second, what they make]. */
export const MIXES = [['Red', 'Yellow', 'Orange'], ['Blue', 'Yellow', 'Green'], ['Red', 'Blue', 'Purple'], ['Red', 'White', 'Pink'], ['Black', 'White', 'Grey'], ['Red', 'Green', 'Brown']]

export function question(random = Math.random) {
  const [a, b, right] = MIXES[Math.floor(random() * MIXES.length)], flip = random() < 0.5
  const wrong = MIXES.map(m => m[2]).filter(c => c !== right).sort(() => random() - 0.5).slice(0, 3), answer = Math.floor(random() * 4)
  wrong.splice(answer, 0, right)
  return { pots: flip ? [b, a] : [a, b], choices: wrong, answer }
}

export class ColourMix extends ClockTime {
  get hint() { return 'Which colour do the two paints make? · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }

  prompt(ctx, pl, a) {
    const [x, y] = this.q.pots
    for (const [k, name] of [[-1, x], [1, y]]) {
      const p = this.sp(this.W / 2 + k * 80, 290, pl), t = this.sp(this.W / 2 + k * 80, 240, pl)
      disc(ctx, p.x, p.y, 34, PAINT[name], 4)
      label(ctx, name, t.x, t.y, 18, { angle: a })
    }
    const plus = this.sp(this.W / 2, 290, pl), eq = this.sp(this.W / 2, 205, pl)
    label(ctx, '+', plus.x, plus.y, 40, { angle: a, fill: C.yellow })
    label(ctx, '= ?', eq.x, eq.y, 26, { angle: a, fill: C.yellow })
  }
}
