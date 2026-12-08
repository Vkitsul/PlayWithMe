// Star Garden: plant one star in every row, every column and every flower bed. Stars never touch, not even
// corner to corner. Tap a square to plant a star, again for a dot (sure it's empty), again to clear it.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

export const N = 7
const BEDS = ['#FFB3C7', '#FFD98A', '#B8E68C', '#9FD8FF', '#C9B5FF', '#FFC09A', '#8FE3C8']

/** Every way to place one star per row and column with no two touching: star column for each row. */
function layouts() {
  const out = [], col = []
  const go = r => {
    if (r === N) return void out.push([...col])
    for (let c = 0; c < N; c++) if (!col.includes(c) && (r === 0 || Math.abs(col[r - 1] - c) > 1)) {
      col[r] = c
      go(r + 1)
    }
    col.length = r
  }
  go(0)
  return out
}
let ALL = null

/** How many layouts put exactly one star in every bed (stops at 2). */
export function count(beds) {
  ALL ??= layouts()
  let n = 0
  for (const cols of ALL) {
    const seen = new Set(cols.map((c, r) => beds[r * N + c]))
    if (seen.size === N && ++n > 1) break
  }
  return n
}

/** Beds grown at random from a hidden answer until the answer is the only one. */
export function makePuzzle(random = Math.random) {
  ALL ??= layouts()
  for (let tries = 0; ; tries++) {
    const stars = ALL[Math.floor(random() * ALL.length)]
    const beds = Array(N * N).fill(-1)
    stars.forEach((c, r) => (beds[r * N + c] = r))
    for (let left = N * N - N; left; ) {
      // Grow a random bed into a random free neighbor.
      const i = Math.floor(random() * N * N)
      if (beds[i] < 0) continue
      const r = Math.floor(i / N), c = i % N
      const next = shuffle([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]], random).find(([y, x]) => y >= 0 && y < N && x >= 0 && x < N && beds[y * N + x] < 0)
      if (!next) continue
      beds[next[0] * N + next[1]] = beds[i]
      left--
    }
    // shortcut: gives up on a single answer after 400 tries; the rule check still accepts any valid garden.
    if (count(beds) === 1 || tries > 400) return { beds, stars }
  }
}

/** Squares breaking a rule: two stars sharing a row, column or bed, or touching. */
export function clashes(beds, grid) {
  const bad = new Set(), stars = grid.flatMap((v, i) => (v === 1 ? [i] : []))
  for (const a of stars) for (const b of stars) {
    if (a >= b) continue
    const ra = Math.floor(a / N), rb = Math.floor(b / N), ca = a % N, cb = b % N
    if (ra === rb || ca === cb || beds[a] === beds[b] || (Math.abs(ra - rb) <= 1 && Math.abs(ca - cb) <= 1)) bad.add(a).add(b)
  }
  return bad
}

export const solved = (beds, grid) => grid.filter(v => v === 1).length === N && !clashes(beds, grid).size

export class StarGarden extends Solo {
  get unit() { return 'time' }
  get hint() { return 'One star per row, column and bed · stars never touch' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 16) / N, (a.h - 40) / N))
    this.ox = Math.round(this.w / 2 - (N * this.k) / 2)
    this.oy = Math.round(a.y + Math.max(16, (a.h - N * this.k) / 2 - 20))
    this.p = makePuzzle()
    /** 0 empty, 1 star, 2 dot. */
    this.grid = Array(N * N).fill(0)
    this.done = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'garden') }

  touchDown(id, x, y) {
    if (this.done) return
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k)
    if (c < 0 || c >= N || r < 0 || r >= N) return
    const i = r * N + c
    this.grid[i] = (this.grid[i] + 1) % 3
    if (this.grid[i] === 1) this.bump(this, 'grow', 1.4)
    this.last = i
    sfx(this.grid[i] === 1 ? 'pop' : 'tick')
    buzz(5)
    if (solved(this.p.beds, this.grid)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + 140, [C.yellow, C.white, '#6CCB5F'], 50)
      this.say('In bloom!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const k = this.k, beds = this.p.beds, bad = clashes(beds, this.grid)
    box(ctx, this.ox - 6, this.oy - 6, N * k + 12, N * k + 12, C.ink, { r: 14 })
    for (let i = 0; i < N * N; i++) {
      const x = this.ox + (i % N) * k, y = this.oy + Math.floor(i / N) * k
      box(ctx, x, y, k, k, BEDS[beds[i]], { r: 0 })
    }
    // Thick lines between beds, thin between squares of the same bed.
    ctx.strokeStyle = C.ink
    for (let i = 0; i < N * N; i++) {
      const r = Math.floor(i / N), c = i % N, x = this.ox + c * k, y = this.oy + r * k
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (c + dx >= N || r + dy >= N) continue
        ctx.lineWidth = beds[i] === beds[i + dx + dy * N] ? 1 : 4
        ctx.beginPath()
        ctx.moveTo(x + dx * k, y + dy * k)
        ctx.lineTo(x + k, y + k)
        ctx.stroke()
      }
    }
    for (let i = 0; i < N * N; i++) {
      const x = this.ox + (i % N) * k + k / 2, y = this.oy + Math.floor(i / N) * k + k / 2
      if (this.grid[i] === 2) label(ctx, '•', x, y, k * 0.5, { fill: 'rgba(36,33,59,0.55)', outline: null })
      if (this.grid[i] === 1) label(ctx, '★', x, y, k * 0.72, { fill: bad.has(i) ? '#E8303F' : C.yellow, scale: i === this.last ? this.grow ?? 1 : 1 })
    }
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['STARS', `${this.grid.filter(v => v === 1).length}/${N}`] })
  }
}
