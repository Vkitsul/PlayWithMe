// Colour Mix: two pots of paint are poured together; tap the colour they make. First to seven. (Scene from Clock
// Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const PAINT = { Red: '#E8323C', Yellow: '#FFD23F', Blue: '#2F6FE0', White: '#FFFFFF', Black: '#222222', Green: '#37B26C', Orange: '#FF8F2E', Purple: '#8A4FD0', Pink: '#FF9EC0', Grey: '#9A9AA6', Brown: '#8A5230' }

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
      // A tin tipped over the bowl, its paint running down.
      this.facing(ctx, this.W / 2 + k * 104, 282, pl, () => {
        const sway = Math.sin(this.time * 2 + k) * 0.04
        ctx.beginPath()
        ctx.moveTo(-k * 30, -8)
        ctx.quadraticCurveTo(-k * 66, -4, -k * 72, 62)
        ctx.lineCap = 'round'
        for (const [w, col] of [[17, C.ink], [11, PAINT[name]]]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        ctx.save()
        ctx.rotate(-k * (1.05 + sway))
        ctx.beginPath()
        ctx.arc(0, -20, 27, Math.PI, 0)
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        box(ctx, -26, -22, 52, 50, '#D8DCE8', { stroke: C.ink, line: 4, r: 7 })
        box(ctx, -26, -6, 52, 20, PAINT[name], { stroke: C.ink, line: 3, r: 2 })
        ctx.beginPath()
        ctx.ellipse(0, -22, 27, 9, 0, 0, Math.PI * 2)
        ctx.fillStyle = PAINT[name]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.restore()
        label(ctx, name, k * 22, 48, 18)
      })
    }
    this.facing(ctx, this.W / 2, 200, pl, () => {
      // The bowl: both paints swirl in it, and the answer shows what they made.
      const done = this.wait || this.over, bowl = () => { ctx.beginPath(); ctx.moveTo(-62, -12); ctx.quadraticCurveTo(-52, 30, 0, 30); ctx.quadraticCurveTo(52, 30, 62, -12); ctx.closePath() }
      bowl()
      ctx.fillStyle = '#FFFDF4'
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 4.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(0, -12, 62, 17, 0, 0, Math.PI * 2)
      ctx.fillStyle = done ? PAINT[this.q.choices[this.q.answer]] ?? C.white : PAINT[x]
      ctx.fill()
      ctx.clip()
      if (!done) for (let k = 0; k < 6; k++) { const u = this.time * 1.5 + k * 1.05; ctx.beginPath(); ctx.ellipse(Math.cos(u) * 34, -12 + Math.sin(u) * 9, 20, 5, Math.sin(u) * 0.3, 0, Math.PI * 2); ctx.fillStyle = PAINT[y]; ctx.fill() }
      ctx.restore()
      ctx.beginPath()
      ctx.ellipse(0, -12, 62, 17, 0, 0, Math.PI * 2)
      ctx.stroke()
      if (!done) label(ctx, '?', 0, -14, 30, { fill: C.yellow })
    })
  }
}
