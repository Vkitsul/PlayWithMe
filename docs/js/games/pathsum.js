// Path Sum: both see the same grid of digits and a target. Drag through neighbouring squares (up, down, left, right)
// so the digits add up to the target exactly. First to find a path scores; then a new target comes. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const N = 5, GOAL = 5

/** A grid and a target made from a random path of 3 to 5 squares, so there is always an answer. */
export function puzzle(random = Math.random) {
  const grid = Array.from({ length: N * N }, () => 1 + Math.floor(random() * 9))
  for (;;) {
    const len = 3 + Math.floor(random() * 3), path = [Math.floor(random() * N * N)]
    while (path.length < len) {
      const i = path.at(-1), next = [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].filter(j => j >= 0 && j < N * N && !path.includes(j))
      if (!next.length) break
      path.push(next[Math.floor(random() * next.length)])
    }
    if (path.length === len) return { grid, target: path.reduce((s, i) => s + grid[i], 0) }
  }
}

/** Whether `path` is a chain of side-by-side squares that adds up to the target. */
export const good = (q, path) => path.length >= 2 && new Set(path).size === path.length && path.every((i, k) => !k || [N, 1].includes(Math.abs(i - path[k - 1])) && (Math.abs(i - path[k - 1]) === N || Math.floor(i / N) === Math.floor(path[k - 1] / N))) && path.reduce((s, i) => s + q.grid[i], 0) === q.target

export class PathSum extends Scene {
  get hint() { return 'Drag through neighbouring squares so the digits add up to the target · first to find one scores · first to five' }

  build() {
    this.score = [0, 0]
    this.q = puzzle()
    this.p = PLAYERS.map(() => ({ path: null }))
    this.k = Math.min(56, (this.W - 40) / N)
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  cell(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * this.k, y: 110 + (N - 1 - Math.floor(i / N)) * this.k } }

  at(x, y, pl) {
    const l = this.lp(x, y, pl)
    for (let i = 0; i < N * N; i++) {
      const c = this.cell(i)
      if (Math.abs(c.x - l.x) < this.k * 0.42 && Math.abs(c.y - l.y) < this.k * 0.42) return i
    }
    return null
  }

  touchDown(id, x, y, pl) {
    const i = this.at(x, y, pl)
    if (this.live && !this.over && !this.wait && i !== null) this.p[pl].path = { id, cells: [i] }
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl].path, i = this.at(x, y, pl)
    if (p?.id !== id || i === null || i === p.cells.at(-1)) return
    // Sliding back onto the previous square takes the last one off.
    if (i === p.cells.at(-2)) return p.cells.pop()
    if (!p.cells.includes(i)) { p.cells.push(i); sfx('tick') }
  }

  touchUp(id, x, y, pl) {
    const p = this.p[pl].path
    if (p?.id !== id) return
    this.p[pl].path = null
    if (this.wait || this.over) return
    if (!good(this.q, p.cells)) return p.cells.length > 1 && sfx('thud')
    this.score[pl]++
    sfx('pop')
    buzz(12)
    this.won1 = { pl, cells: p.cells }
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(1, () => {
      this.wait = false
      this.won1 = null
      this.q = puzzle()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.p[pl], shown = this.won1?.cells ?? me.path?.cells ?? []
      for (let i = 0; i < N * N; i++) {
        const c = this.cell(i), p = this.sp(c.x, c.y, pl), on = shown.includes(i)
        // Paving slabs: one that is stepped on sinks and lights up.
        const w = this.k * 0.9, down = on ? 4 : 0
        box(ctx, p.x - w / 2, p.y - w / 2 + 5, w, w - 2, '#6B6478', { stroke: C.ink, line: 2.5, r: 11 })
        box(ctx, p.x - w / 2, p.y - w / 2 + down, w, w - 3, on ? (this.won1 ? PLAYER_COLOR[this.won1.pl] : '#FFD95E') : (i + Math.floor(i / N)) % 2 ? '#F1E8D8' : '#FFFAF0', { stroke: C.ink, line: 2.5, r: 11 })
        box(ctx, p.x - w / 2 + 7, p.y - w / 2 + 4 + down, w - 14, 4, 'rgba(255,255,255,0.6)', { r: 2 })
      }
      for (const [w, col] of [[15, C.ink], [9, this.won1 ? C.yellow : PLAYER_COLOR[pl]]]) for (let k = 1; k < shown.length; k++) {
        const u = this.cell(shown[k - 1]), v = this.cell(shown[k]), p = this.sp(u.x, u.y, pl), q = this.sp(v.x, v.y, pl)
        seg(ctx, p.x, p.y + 2, q.x, q.y + 2, col, w)
      }
      for (let i = 0; i < N * N; i++) { const c = this.cell(i), p = this.sp(c.x, c.y, pl), on = shown.includes(i); label(ctx, String(this.q.grid[i]), p.x, p.y + (on ? 2 : -1), this.k * 0.46, { angle: a, ...(on ? {} : { fill: C.ink, outline: null }) }) }
      const sum = (me.path?.cells ?? []).reduce((s, i) => s + this.q.grid[i], 0)
      const t = this.sp(this.W / 2, 50, pl), t2 = this.sp(this.W / 2, 400 - 80 + 50, pl)
      label(ctx, `Target ${this.q.target}${me.path ? ` · now ${sum}` : ''}`, t.x, t.y, 24, { angle: a, fill: sum > this.q.target ? '#FFB3BB' : C.white })
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t2.x, t2.y, 15, { angle: a, alpha: 0.85 })
    }
  }
}
