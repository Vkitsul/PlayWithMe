// Fold the Cube: six squares with pictures, ready to be folded into a cube. Which picture ends up opposite the one asked for?
// (Scene from Clock Time.)

import { C, box, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

const ART = ['⭐', '🍎', '🌙', '🐟', '🍀', '🎈', '🔔', '⚽'], neg = v => v.map(a => -a || 0)

/** Roll a cube over the squares: which way each one faces when folded, or null if two land on the same side. */
export function fold(cells) {
  const key = (x, y) => `${x},${y}`, left = new Set(cells.map(c => key(...c))), out = new Map([[key(...cells[0]), { up: [0, 0, 1], north: [0, 1, 0], east: [1, 0, 0] }]])
  left.delete(key(...cells[0]))
  for (const [at, { up, north, east }] of out) {
    const [x, y] = at.split(',').map(Number)
    for (const [dx, dy, to] of [[1, 0, { up: east, east: neg(up), north }], [-1, 0, { up: neg(east), east: up, north }], [0, 1, { up: north, north: neg(up), east }], [0, -1, { up: neg(north), north: up, east }]])
      if (left.delete(key(x + dx, y + dy))) out.set(key(x + dx, y + dy), to)
  }
  const faces = cells.map(c => out.get(key(...c))?.up)
  return faces.includes(undefined) || new Set(faces.map(String)).size < 6 ? null : faces
}

export function net(random = Math.random) {
  for (;;) {
    const cells = [[0, 0]]
    while (cells.length < 6) {
      const [x, y] = cells[Math.floor(random() * cells.length)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(random() * 4)]
      if (!cells.some(c => c[0] === x + dx && c[1] === y + dy)) cells.push([x + dx, y + dy])
    }
    const faces = fold(cells), xs = cells.map(c => c[0]), ys = cells.map(c => c[1])
    // Lying down, so that it fits.
    if (!faces || Math.max(...ys) - Math.min(...ys) > 2) continue
    const art = ART.map(v => [random(), v]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(p => p[1]), ask = Math.floor(random() * 6), right = faces.findIndex(f => `${f}` === `${neg(faces[ask])}`)
    const choices = art.filter((_, i) => i !== ask && i !== right).slice(0, 3), answer = Math.floor(random() * 4)
    choices.splice(answer, 0, art[right])
    return { cells: cells.map(([x, y]) => [x - (Math.max(...xs) + Math.min(...xs)) / 2, y - (Math.max(...ys) + Math.min(...ys)) / 2]), art, ask, right, choices, answer }
  }
}

export class FoldCube extends ClockTime {
  get hint() { return 'Fold it up in your head · what lies opposite? · first to seven' }
  ask() { return net() }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  prompt(ctx, pl, a) {
    if (!this.live && !this.over) return
    const { cells, art, ask, right } = this.q, t = this.sp(this.W / 2, 372, pl), k = 56
    cells.forEach(([x, y], i) => {
      const p = this.sp(this.W / 2 + x * k, 262 + y * k, pl)
      box(ctx, p.x - k / 2, p.y - k / 2 + 8, k, k, 'rgba(20,10,50,0.45)', { r: 5 })
    })
    cells.forEach(([x, y], i) => {
      const p = this.sp(this.W / 2 + x * k, 262 + y * k, pl)
      box(ctx, p.x - k / 2, p.y - k / 2, k, k, i === ask ? '#FFC93D' : this.wait && i === right ? '#9BE08A' : '#FFFDF4', { stroke: C.ink, line: 4, r: 5 })
      ctx.setLineDash([5, 5])
      box(ctx, p.x - k / 2 + 6, p.y - k / 2 + 6, k - 12, k - 12, null, { stroke: 'rgba(36,33,59,0.18)', line: 2, r: 4 })
      ctx.setLineDash([])
      label(ctx, art[i], p.x, p.y, 32, { angle: a, outline: null })
    })
    label(ctx, `What is opposite ${art[ask]}?`, t.x, t.y, 23, { angle: a, fill: C.yellow })
  }
}
