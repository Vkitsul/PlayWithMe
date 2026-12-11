// Dice Total: a handful of dice lands; tap their total. First right answer scores; first to seven. (Scene from
// Clock Time.)

import { C, box, disc } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** Pip spots of each face, from -1 to 1. */
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }

export function question(random = Math.random) {
  const dice = Array.from({ length: 3 + Math.floor(random() * 4) }, () => 1 + Math.floor(random() * 6)), total = dice.reduce((a, b) => a + b, 0)
  const pool = [total + 1, total - 1, total + 2, total - 2, total + 3, total - 3]
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, total)
  return { dice, tilt: dice.map(() => (random() - 0.5) * 0.6), choices: choices.map(String), answer }
}

export class DiceTotal extends ClockTime {
  get hint() { return 'Add up the dice · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  prompt(ctx, pl, a) {
    const { dice, tilt } = this.q, s = 46
    dice.forEach((v, k) => {
      const p = this.sp(this.W / 2 + ((k % 3) - 1) * 80, dice.length > 3 ? (k < 3 ? 320 : 240) : 280, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a + tilt[k])
      box(ctx, -s / 2, -s / 2, s, s, '#FFFDF7', { stroke: C.ink, line: 3.5, r: 9 })
      for (const [x, y] of PIPS[v]) disc(ctx, x * s * 0.27, y * s * 0.27, s * 0.09, C.ink, 0, false)
      ctx.restore()
    })
  }
}
