// Tally Marks: count the marks; every crossed group is five. Tap the right total. First right answer scores; first
// to seven. (Scene from Clock Time.)

import { seg } from '../draw.js'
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
    const { total } = this.q, groups = Math.ceil(total / 5), rows = Math.ceil(groups / 4)
    this.panel(ctx, pl, a, 160, () => {
      // Scratched in one after the other, a little crooked.
      const drawn = this.age * 45
      for (let i = 0; i < total; i++) {
        const u = Math.min(1, drawn - i)
        if (u <= 0) break
        const g = Math.floor(i / 5), k = i % 5, n = g < (rows - 1) * 4 ? 4 : groups - (rows - 1) * 4, gx = ((g % 4) - (n - 1) / 2) * 78, gy = 4 + (Math.floor(g / 4) - (rows - 1) / 2) * 64, bend = Math.sin(i * 7.3) * 2.5
        const [x0, y0, x1, y1] = k === 4 ? [-31, 13 + bend, 31, -13] : [-21 + k * 14 + bend, -22, -21 + k * 14 - bend, 22]
        seg(ctx, gx + x0, gy + y0, gx + x0 + (x1 - x0) * u, gy + y0 + (y1 - y0) * u, k === 4 ? '#E0562F' : '#4A3B63', 5.5)
      }
    })
  }
}
