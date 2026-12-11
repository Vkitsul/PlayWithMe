// Prime Pick: four numbers, and only one of them is prime (it divides only by 1 and itself). Tap it first to score;
// the others are odd too, so look closer. First to seven. (Scene from Clock Time.)

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const prime = n => n > 1 && [...Array(Math.floor(Math.sqrt(n)) + 1).keys()].slice(2).every(d => n % d)

export function question(random = Math.random) {
  const odd = () => 2 * (4 + Math.floor(random() * 46)) + 1
  let p
  do p = odd()
  while (!prime(p))
  const wrong = []
  while (wrong.length < 3) { const n = odd(); if (!prime(n) && !wrong.includes(n)) wrong.push(n) }
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, p)
  return { choices: choices.map(String), answer }
}

export class PrimePick extends ClockTime {
  get hint() { return 'Tap the one prime number: it divides only by 1 and itself · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }

  prompt(ctx, pl, a) {
    const p = this.sp(this.W / 2, 280, pl)
    label(ctx, 'Which one is prime?', p.x, p.y, 28, { angle: a, fill: C.yellow })
  }
}
