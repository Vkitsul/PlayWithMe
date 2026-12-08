// Shade Out: shade squares so no number repeats in any row or column among the squares left white. Shaded squares may
// not touch side by side, and the white ones must all stay joined. Tap to shade, tap again to ring a square you
// are sure stays white, once more to clear it.

import { buzz, sfx } from '../engine.js'
import { C, circle, label } from '../draw.js'
import { Solo, shuffle, tile } from '../solo.js'

export const N = 6
const near = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => i % N + dc >= 0 && i % N + dc < N && Math.floor(i / N) + dr >= 0 && Math.floor(i / N) + dr < N).map(([dc, dr]) => i + dr * N + dc)

/** Whether the white squares (not in `dark`) form one group. */
export function joined(dark) {
  const start = [...Array(N * N).keys()].find(i => !dark.has(i)), seen = new Set([start]), q = [start]
  while (q.length) for (const j of near(q.pop())) if (!dark.has(j) && !seen.has(j)) {
    seen.add(j)
    q.push(j)
  }
  return seen.size === N * N - dark.size
}

/** Squares breaking a rule: repeated white numbers, and shaded squares side by side. With `sure`, a repeat only
 * counts when both squares are ringed as staying white, so the grid is not all red before you start. */
export function clashes(grid, dark, sure = null) {
  const bad = new Set()
  for (let i = 0; i < N * N; i++) {
    if (dark.has(i)) {
      for (const j of near(i)) if (dark.has(j)) bad.add(i)
      continue
    }
    for (let j = i + 1; j < N * N; j++) {
      if (dark.has(j) || grid[j] !== grid[i] || (i % N !== j % N && Math.floor(i / N) !== Math.floor(j / N))) continue
      if (!sure || (sure.has(i) && sure.has(j))) bad.add(i).add(j)
    }
  }
  return bad
}

export const solved = (grid, dark) => !clashes(grid, dark).size && joined(dark)

/** A puzzle: a Latin square on the white squares of a valid shading, each shaded square copying a number in its line. */
export function makePuzzle(random = Math.random) {
  const dark = new Set()
  for (const i of shuffle([...Array(N * N).keys()], random)) {
    if (dark.size >= 11) break
    if (near(i).some(j => dark.has(j))) continue
    dark.add(i)
    if (!joined(dark)) dark.delete(i)
  }
  const rows = shuffle([...Array(N).keys()], random), cols = shuffle([...Array(N).keys()], random), sym = shuffle([1, 2, 3, 4, 5, 6], random)
  const grid = Array.from({ length: N * N }, (_, i) => sym[(rows[Math.floor(i / N)] + cols[i % N]) % N])
  for (const i of dark) {
    const c = i % N, r = Math.floor(i / N)
    const line = [...Array(N).keys()].flatMap(k => [r * N + k, k * N + c]).filter(j => j !== i && !dark.has(j))
    grid[i] = grid[line[Math.floor(random() * line.length)]]
  }
  return { grid, dark }
}

export class ShadeOut extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Shade repeats away · shaded squares never touch · white stays joined' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 16) / N, (a.h - 40) / N))
    this.ox = Math.round(this.w / 2 - (N * this.k) / 2)
    this.oy = Math.round(a.y + Math.max(10, (a.h - N * this.k) / 2 - 30))
    this.p = makePuzzle()
    this.dark = new Set()
    this.ring = new Set()
    this.done = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'dojo') }

  touchDown(id, x, y) {
    if (this.done) return
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k)
    if (c < 0 || c >= N || r < 0 || r >= N) return
    const i = r * N + c
    if (this.dark.has(i)) {
      this.dark.delete(i)
      this.ring.add(i)
    } else if (this.ring.has(i)) this.ring.delete(i)
    else this.dark.add(i)
    sfx(this.dark.has(i) ? 'tap' : 'tick')
    buzz(6)
    if (solved(this.p.grid, this.dark)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + 100, [C.yellow, C.white, '#6CCB5F'], 50)
      this.say('Solved!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      sfx('cheer')
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const k = this.k, bad = clashes(this.p.grid, this.dark, this.ring)
    for (let i = 0; i < N * N; i++) {
      const x = this.ox + (i % N) * k, y = this.oy + Math.floor(i / N) * k, dark = this.dark.has(i)
      tile(ctx, x + 3, y + 3, k - 6, k - 10, dark ? '#3A3456' : C.cream, { r: 10, depth: dark ? 2 : 4, light: dark ? null : undefined })
      label(ctx, `${this.p.grid[i]}`, x + k / 2, y + k / 2 - 3, k * 0.46, { fill: dark ? 'rgba(255,255,255,0.35)' : bad.has(i) ? '#E8303F' : C.ink, outline: null })
      if (dark && bad.has(i)) {
        circle(ctx, x + k / 2, y + k / 2 - 3, k * 0.36)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#FF7A85'
        ctx.stroke()
      }
      if (this.ring.has(i)) {
        circle(ctx, x + k / 2, y + k / 2 - 3, k * 0.33)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#3A62C9'
        ctx.stroke()
      }
    }
    this.drawHud(ctx, this.clock, { title: 'TIME' })
  }
}
