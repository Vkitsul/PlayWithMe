// Sale Price: a price tag and a discount. Tap what it costs after the discount; one wrong choice is the discount
// itself, so read the question. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const OFFS = [10, 20, 25, 50, 75]

export function question(random = Math.random) {
  const off = OFFS[Math.floor(random() * OFFS.length)], price = 20 * (1 + Math.floor(random() * 10))
  const pay = (price * (100 - off)) / 100, saved = price - pay
  const pool = [saved, price, price - off, pay + 5, pay - 5, pay + 10, pay - 10, pay + 20].filter(v => v > 0 && v !== pay && Number.isInteger(v))
  const wrong = pool.filter((v, i) => pool.indexOf(v) === i).sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...wrong]
  choices.splice(answer, 0, pay)
  return { off, price, choices: choices.map(String), answer }
}

export class SalePrice extends ClockTime {
  get hint() { return 'What does it cost after the discount? · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.ground(ctx, 'city') }

  prompt(ctx, pl, a) {
    const { off, price } = this.q, c = this.sp(this.W / 2, 275, pl), d = this.sp(this.W / 2 + 70, 320, pl)
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(a)
    box(ctx, -80, -45, 160, 90, '#FFFDF7', { stroke: C.ink, line: 4, r: 14 })
    ctx.restore()
    label(ctx, String(price), c.x, c.y, 44, { angle: a, fill: C.ink, outline: null })
    label(ctx, `−${off}%`, d.x, d.y, 30, { angle: a, fill: '#E0364F' })
  }
}
