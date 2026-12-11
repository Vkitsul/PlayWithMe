// Tally Marks: count the marks; every crossed group is five. Tap the right total. First right answer scores; first
// to seven. (Scene from Clock Time.)

import { C, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

export function question(random = Math.random) {
  const total = 8 + Math.floor(random() * 33)
  const pool = [total + 1, total - 1, total + 5, total - 5, total + 2, total - 2].filter(v => v > 0)
  const wrong = pool.sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, total)
  return { total, choices: choices.map(String), answer }
}

export class TallyMarks extends ClockTime {
  get hint() { return 'Count the marks: each crossed bundle is five · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'western') }

  prompt(ctx, pl, a) {
    const { total } = this.q, groups = Math.ceil(total / 5)
    for (let g = 0; g < groups; g++) {
      const n = Math.min(5, total - g * 5), gx = this.W / 2 + ((g % 4) - 1.5) * 82, gy = 340 - Math.floor(g / 4) * 62
      for (let k = 0; k < Math.min(n, 4); k++) {
        const p = this.sp(gx - 21 + k * 14, gy - 22, pl), q = this.sp(gx - 21 + k * 14, gy + 22, pl)
        seg(ctx, p.x, p.y, q.x, q.y, C.white, 5)
      }
      if (n === 5) {
        const p = this.sp(gx - 32, gy - 14, pl), q = this.sp(gx + 32, gy + 14, pl)
        seg(ctx, p.x, p.y, q.x, q.y, '#E9A23B', 5)
      }
    }
  }
}
