// How Many Ways? From the house to the star along the streets, only to the right and up, and not through the roadworks. How many ways
// are there? (Scene from Clock Time.)

import { C, disc, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

/** Ways over a town of w by h blocks; `shut` is a crossing nobody may use. */
export function ways(w, h, shut = null) {
  const n = []
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) n[y * (w + 1) + x] = shut && shut[0] === x && shut[1] === y ? 0 : !x && !y ? 1 : (x ? n[y * (w + 1) + x - 1] : 0) + (y ? n[(y - 1) * (w + 1) + x] : 0)
  return n.at(-1)
}

export function town(random = Math.random) {
  for (;;) {
    const w = 2 + Math.floor(random() * 3), h = 1 + Math.floor(random() * 2), shut = random() < 0.6 ? [Math.floor(random() * (w + 1)), Math.floor(random() * (h + 1))] : null, right = ways(w, h, shut)
    if (right < 2) continue
    const wrong = new Set()
    while (wrong.size < 3) { const v = right + Math.floor(random() * 9) - 4; if (v > 0 && v !== right) wrong.add(v) }
    const answer = Math.floor(random() * 4), choices = [...wrong].map(String)
    choices.splice(answer, 0, `${right}`)
    return { w, h, shut, choices, answer }
  }
}

export class WayCount extends ClockTime {
  get hint() { return 'Count the ways from the house to the star · only right and up, not through the roadworks · first to seven' }
  ask() { return town() }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    const { w, h, shut } = this.q, t = this.sp(this.W / 2, 374, pl), at = (x, y) => this.sp(this.W / 2 + (x - w / 2) * 64, 262 + (y - h / 2) * 64, pl)
    for (const layer of [0, 1]) for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (x + dx > w || y + dy > h) continue
      const p = at(x, y), q = at(x + dx, y + dy)
      seg(ctx, p.x, p.y, q.x, q.y, layer ? '#FFFDF4' : C.ink, layer ? 12 : 20)
    }
    for (const [x, y, art] of [[0, 0, '🏠'], [w, h, '⭐'], ...(shut ? [[...shut, '🚧']] : [])]) { const p = at(x, y); disc(ctx, p.x, p.y, 18, '#CFE6F7', 3.5, false); label(ctx, art, p.x, p.y, 21, { angle: a, outline: null }) }
    label(ctx, 'Only right and up', t.x, t.y, 21, { angle: a, fill: C.yellow })
  }
}
