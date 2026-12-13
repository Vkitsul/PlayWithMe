// Three Views: the same little heap as Cube Count (games/cubecount.js). Walk round it in your head: how many squares do you see from above,
// from the left or from the right?

import { C, label } from '../draw.js'
import { CubeCount, N, question } from './cubecount.js'

const SIDES = ['from above', 'from the left', 'from the right'], ROW = [0, 1, 2]

/** What is seen of the heap h. Columns never grow towards the front, so the ones at the back show their full height. */
export const seenFrom = (h, side) => (side === 0 ? h.filter(Boolean).length : ROW.reduce((s, k) => s + (side === 1 ? h[k] : h[k * N]), 0))

export function view(random = Math.random) {
  for (;;) {
    const { h } = question(random), side = Math.floor(random() * 3), right = seenFrom(h, side), all = h.reduce((s, v) => s + v, 0)
    const wrong = [...new Set([...[0, 1, 2].map(k => seenFrom(h, k)), all, right + 1, right - 1, right + 2])].filter(v => v > 0 && v !== right).slice(0, 3), answer = Math.floor(random() * 4)
    if (wrong.length < 3) continue
    const choices = wrong.sort(() => random() - 0.5).map(String)
    choices.splice(answer, 0, `${right}`)
    return { h, side, choices, answer }
  }
}

export class FromTheFront extends CubeCount {
  get hint() { return 'How many squares do you see from that side? · yellow above, blue left, red right · first to seven' }
  get tints() { return ['#FFD86B', '#5AA9F0', '#F0707A'] }
  ask() { return view() }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    super.prompt(ctx, pl, a)
    const t = this.sp(this.W / 2, 186, pl)
    label(ctx, `Squares seen ${SIDES[this.q.side]}?`, t.x, t.y, 21, { angle: a, fill: ['#FFD86B', '#9CCBFF', '#FFA5AC'][this.q.side] || C.yellow })
  }
}
