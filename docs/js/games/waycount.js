// How Many Ways? From the house to the star along the streets, only to the right and up, and not through the roadworks. How many ways
// are there? (Scene from Clock Time.)

import { C, box, disc, label, seg } from '../draw.js'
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
    const { w, h, shut } = this.q, t = this.sp(this.W / 2, 374, pl), K = 74, at = (x, y) => this.sp(this.W / 2 + (x - w / 2) * K, 262 + (y - h / 2) * K, pl)
    // The blocks between the streets: houses with roofs, and a little park here and there.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.facing(ctx, this.W / 2 + (x + 0.5 - w / 2) * K, 262 + (y + 0.5 - h / 2) * K, pl, () => {
      const park = (x * 2 + y * 3 + w) % 4 === 0
      box(ctx, -25, -25, 50, 50, park ? '#8FD077' : '#D9C6A8', { stroke: C.ink, line: 3, r: 8 })
      if (park) for (const [u, v] of [[-10, -6], [10, -10], [2, 10]]) disc(ctx, u, v, 8.5, '#4FA84A', 2.5, false)
      else for (const e of [-1, 1]) { box(ctx, e * 11 - 9, -14, 18, 30, ['#F0A08A', '#8FB8E8', '#F3D27A'][(x + y + (e > 0 ? 1 : 0)) % 3], { stroke: C.ink, line: 2.5, r: 3 }); seg(ctx, e * 11, -12, e * 11, 14, 'rgba(36,33,59,0.35)', 2.5) }
    })
    for (const layer of [0, 1]) for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (x + dx > w || y + dy > h) continue
      const p = at(x, y), q = at(x + dx, y + dy)
      seg(ctx, p.x, p.y, q.x, q.y, layer ? '#6B6890' : C.ink, layer ? 17 : 23)
      if (layer) for (const f of [0.35, 0.65]) seg(ctx, p.x + (q.x - p.x) * (f - 0.07), p.y + (q.y - p.y) * (f - 0.07), p.x + (q.x - p.x) * (f + 0.07), p.y + (q.y - p.y) * (f + 0.07), '#FFE9A8', 2.5)
    }
    for (const [x, y, art] of [[0, 0, '🏠'], [w, h, '⭐'], ...(shut ? [[...shut, '🚧']] : [])]) { const p = at(x, y); disc(ctx, p.x, p.y, 20 + (art === '⭐' ? Math.sin(this.time * 5) * 1.5 : 0), art === '🚧' ? '#FFC9B8' : '#CFE6F7', 3.5, false); label(ctx, art, p.x, p.y, 23, { angle: a, outline: null }) }
    label(ctx, 'Only right and up', t.x, t.y, 21, { angle: a, fill: C.yellow })
  }
}
