// Paper Punch: a sheet is folded, once or twice, and then punched. Tap every hole there will be when it is opened again. A
// wrong square stops you for a moment. Scene from Quarter Turn. First to five.

import { C, box, disc, seg } from '../draw.js'
import { N, QuarterTurn } from './quarterturn.js'

const CELL = 24, TOP = 370

/** All squares with a hole after opening: across the fold line for each fold. */
export function opened(holes, folds) {
  return [...new Set(folds.reduce((all, f) => [...all, ...all.map(i => (f === 'side' ? i - (i % N) + N - 1 - (i % N) : (N - 1 - Math.floor(i / N)) * N + (i % N)))], holes))]
}

/** Which quarter or half of the sheet stays on the table, how it was folded, and where it is punched. */
export function fold(random = Math.random) {
  const folds = [['side'], ['up'], ['side', 'up']][Math.floor(random() * 3)], right = random() < 0.5, low = random() < 0.5
  const on = [...Array(N * N).keys()].filter(i => (!folds.includes('side') || i % N >= N / 2 === right) && (!folds.includes('up') || Math.floor(i / N) >= N / 2 === low))
  const holes = [...on].sort(() => random() - 0.5).slice(0, folds.length === 2 ? 1 + Math.floor(random() * 2) : 2 + Math.floor(random() * 2))
  return { on, holes, folds, want: opened(holes, folds) }
}

export class PaperPunch extends QuarterTurn {
  get hint() { return 'Tap every hole the sheet will have when it is unfolded · first to five' }
  get cheer() { return 'Unfolded!' }

  make() { return fold() }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  /** The folded sheet: the part on top, the folded-away part as an outline. */
  show(ctx, pl) {
    const q = this.q, at = (c, r) => this.sp(this.W / 2 + (c - N / 2) * CELL, TOP - r * CELL, pl)
    const line = (a, b, col, w) => seg(ctx, a.x, a.y, b.x, b.y, col, w)
    const a = at(0, 0), b = at(N, N)
    // Where the sheet lay before it was folded, then the folded paper standing off the table.
    ctx.setLineDash([6, 6])
    box(ctx, Math.min(a.x, b.x), Math.min(a.y, b.y), N * CELL, N * CELL, 'rgba(36,33,59,0.2)', { stroke: 'rgba(255,253,244,0.7)', line: 2.5, r: 4 })
    ctx.setLineDash([])
    for (const [grow, fill, down] of [[4, 'rgba(36,33,59,0.35)', 7], [3, C.ink, 0]]) for (const i of q.on) {
      const p = at((i % N) + 0.5, Math.floor(i / N) + 0.5)
      box(ctx, p.x - CELL / 2 - grow, p.y - CELL / 2 - grow + down, CELL + grow * 2, CELL + grow * 2, fill)
    }
    for (const i of q.on) {
      const p = at((i % N) + 0.5, Math.floor(i / N) + 0.5)
      box(ctx, p.x - CELL / 2 - 0.5, p.y - CELL / 2 - 0.5, CELL + 1, CELL + 1, C.cream)
      if (!q.holes.includes(i)) continue
      disc(ctx, p.x, p.y, 7.5, '#6B4226', 2.5, false)
      disc(ctx, p.x, p.y + 2, 5, '#A5693B', 0, false)
    }
    if (q.folds.includes('side')) line(at(N / 2, 0), at(N / 2, N), '#FF7A2F', 4)
    if (q.folds.includes('up')) line(at(0, N / 2), at(N, N / 2), '#FF7A2F', 4)
  }
}
