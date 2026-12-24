// Sale Price: a price tag and a discount. Tap what it costs after the discount; one wrong choice is the discount
// itself, so read the question. First right answer scores; first to seven. (Scene from Clock Time.)

import { C, disc, label, seg } from '../draw.js'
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
    const { off, price } = this.q
    this.panel(ctx, pl, a, 150, () => {
      // A tag on a string that swings to rest, and a sticker slapped onto it.
      const t = this.age, swing = Math.sin(t * 5) * 0.3 * Math.exp(-t * 1.2) + Math.sin(this.time * 1.5) * 0.015, u = Math.min(1, Math.max(0, t - 0.25) / 0.18)
      ctx.translate(-120, 4)
      seg(ctx, -28, -58, 12, 0, C.ink, 4)
      seg(ctx, -28, -58, 12, 0, '#D9A066', 2)
      ctx.rotate(swing)
      ctx.beginPath()
      for (const [x, y] of [[0, 0], [30, -44], [206, -44], [206, 44], [30, 44]]) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 9
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.fillStyle = '#8FE0C4'
      ctx.fill()
      disc(ctx, 20, 0, 7, C.cream, 3.5, false)
      label(ctx, String(price), 104, 2, 54, { fill: C.ink, outline: null })
      if (!u) return
      ctx.translate(210, -24)
      ctx.rotate(0.18)
      ctx.scale(2.2 - 1.2 * u, 2.2 - 1.2 * u)
      ctx.beginPath()
      for (let k = 0; k < 24; k++) ctx.lineTo(Math.cos((k * Math.PI) / 12) * (k % 2 ? 36 : 43), Math.sin((k * Math.PI) / 12) * (k % 2 ? 36 : 43))
      ctx.closePath()
      ctx.fillStyle = '#FF5A6B'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      label(ctx, `−${off}%`, 0, 1, 25)
    })
  }
}
