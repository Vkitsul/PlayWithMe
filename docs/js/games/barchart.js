// Bar Chart: how much fruit was picked? Read it off the bars. (Scene from Clock Time.)

import { C, box, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const FRUIT = ['🍎', '🍐', '🍌', '🍒', '🍋', '🍇'], COLOR = ['#FF6B6B', '#8CC152', '#FFD24A', '#E0455E', '#F5E663', '#9B6BD3'], BASE = 214, STEP = 12

/** Four bars of one to ten, a question about them and four answers. */
export function chart(random = Math.random) {
  const kinds = FRUIT.map((_, i) => [random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(k => k[1]), bars = kinds.map(k => ({ k, n: 1 + Math.floor(random() * 10) })), [a, b] = bars
  const ask = [
    [`${FRUIT[a.k]} and ${FRUIT[b.k]} together?`, a.n + b.n],
    [`How many more ${FRUIT[(a.n > b.n ? a : b).k]} than ${FRUIT[(a.n > b.n ? b : a).k]}?`, Math.abs(a.n - b.n)],
    ['How many in all?', bars.reduce((s, o) => s + o.n, 0)],
    [`All but the ${FRUIT[a.k]}?`, bars.reduce((s, o) => s + o.n, 0) - a.n],
  ][Math.floor(random() * 4)], wrong = new Set()
  if (!ask[1]) return chart(random)
  while (wrong.size < 3) { const w = ask[1] + Math.floor(random() * 9) - 4; if (w > 0 && w !== ask[1]) wrong.add(w) }
  const answer = Math.floor(random() * 4), choices = [...wrong].map(String)
  choices.splice(answer, 0, `${ask[1]}`)
  // Shown in another order than asked.
  return { bars: [bars[2], a, bars[3], b].sort((x, y) => x.k - y.k), text: ask[0], right: ask[1], choices, answer }
}

export class BarChart extends ClockTime {
  get hint() { return 'Read the bars and work out the answer · first to seven' }
  ask() { return chart() }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 268, pl), t = this.sp(this.W / 2, 372, pl)
    box(ctx, m.x - 160, m.y - 84, 320, 168, '#FFFDF4', { stroke: C.ink, line: 5, r: 14 })
    if (!this.live && !this.over) return
    for (let v = 0; v <= 10; v += 2) {
      const p = this.sp(66, BASE + v * STEP, pl), q = this.sp(334, BASE + v * STEP, pl), n = this.sp(50, BASE + v * STEP, pl)
      seg(ctx, p.x, p.y, q.x, q.y, v ? 'rgba(36,33,59,0.15)' : C.ink, v ? 2 : 4)
      label(ctx, `${v}`, n.x, n.y, 13, { angle: a, fill: C.ink, outline: null })
    }
    this.q.bars.forEach(({ k, n }, i) => {
      const x = 105 + i * 62, f = this.sp(x, BASE - 16, pl)
      // The bar grows up as the question comes in, lit down one side.
      const u = Math.min(1, this.age * 2.2 - i * 0.15), tall = Math.max(0.05, 1 - (1 - Math.max(0, u)) ** 3) * n * STEP, foot = this.sp(x, BASE, pl), up = pl ? 0 : -tall
      box(ctx, foot.x - 19, foot.y + up, 38, tall, COLOR[k], { stroke: C.ink, line: 3.5, r: 5 })
      if (tall > 12) box(ctx, foot.x - 14, foot.y + up + 5, 6, tall - 10, 'rgba(255,255,255,0.4)', { r: 3 })
      label(ctx, FRUIT[k], f.x, f.y, 21, { angle: a, outline: null })
    })
    label(ctx, this.q.text, t.x, t.y, 23, { angle: a, fill: C.yellow })
  }
}
