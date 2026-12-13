// How Many Legs? Spiders have eight, insects six, and snakes have none. (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const LEGS = [['🕷️', 8], ['🐜', 6], ['🐝', 6], ['🐞', 6], ['🐓', 2], ['🦆', 2], ['🐕', 4], ['🐈', 4], ['🐖', 4], ['🐢', 4], ['🐍', 0], ['🐟', 0], ['🐌', 0]]

/** A group of animals that grows: three to six of them. */
export function zoo(random = Math.random) {
  const all = Array.from({ length: 3 + Math.floor(random() * 4) }, () => LEGS[Math.floor(random() * LEGS.length)]), right = all.reduce((s, [, n]) => s + n, 0), wrong = new Set()
  if (right < 6) return zoo(random)
  while (wrong.size < 3) { const w = right + 2 * (Math.floor(random() * 7) - 3); if (w > 0 && w !== right) wrong.add(w) }
  const answer = Math.floor(random() * 4), choices = [...wrong].map(String)
  choices.splice(answer, 0, `${right}`)
  return { all, choices, answer }
}

export class Legs extends ClockTime {
  get hint() { return 'Count all the legs · spiders 8, insects 6, birds 2, snakes, fish and snails none · first to seven' }
  ask() { return zoo() }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 262, pl), t = this.sp(this.W / 2, 368, pl)
    box(ctx, m.x - 150, m.y - 76, 300, 152, '#E9F6D8', { stroke: C.ink, line: 5, r: 18 })
    if (!this.live && !this.over) return
    const { all } = this.q, top = Math.ceil(all.length / 2)
    all.forEach(([art], i) => {
      const row = i < top ? top : all.length - top, k = i < top ? i : i - top, p = this.sp(this.W / 2 + (k - (row - 1) / 2) * 92, i < top ? 296 : 228, pl)
      label(ctx, art, p.x, p.y, 46, { angle: a, outline: null })
    })
    label(ctx, 'How many legs?', t.x, t.y, 22, { angle: a, fill: C.yellow })
  }
}
