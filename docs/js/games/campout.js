// Camp Out: pitch one tent beside every tree, straight up, down or sideways from it. Tents never touch each other,
// not even corner to corner, and the numbers round the edge say how many tents go in each row and column. Tap a
// square for a tent, again for grass (a note that no tent goes there), once more to clear it.

import { buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'
import { Solo, shuffle, tile } from '../solo.js'

export const N = 7
const side = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => i % N + dc >= 0 && i % N + dc < N && Math.floor(i / N) + dr >= 0 && Math.floor(i / N) + dr < N).map(([dc, dr]) => i + dr * N + dc)
const ring = i => {
  const out = []
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const c = i % N + dc, r = Math.floor(i / N) + dr
    if ((dr || dc) && c >= 0 && c < N && r >= 0 && r < N) out.push(r * N + c)
  }
  return out
}

/** Trees, and the tent counts per row and column, from a camp laid out at random. */
export function makeCamp(random = Math.random) {
  for (;;) {
    const tents = new Set(), trees = new Set()
    for (const i of shuffle([...Array(N * N).keys()], random)) {
      if (tents.size >= 10) break
      if (trees.has(i) || ring(i).some(j => tents.has(j))) continue
      // Every tent needs a tree of its own beside it.
      const spot = shuffle(side(i), random).find(j => !tents.has(j) && !trees.has(j))
      if (spot === undefined) continue
      tents.add(i)
      trees.add(spot)
    }
    if (tents.size < 8) continue
    const rows = Array(N).fill(0), cols = Array(N).fill(0)
    for (const i of tents) {
      rows[Math.floor(i / N)]++
      cols[i % N]++
    }
    return { trees, rows, cols, tents }
  }
}

/** Whether every tree can have its own tent beside it (a matching between trees and tents). */
export function paired(trees, tents) {
  if (trees.size !== tents.size) return false
  const owner = new Map()
  const tryTree = (t, seen) => side(t).filter(j => tents.has(j)).some(j => {
    if (seen.has(j)) return false
    seen.add(j)
    if (!owner.has(j) || tryTree(owner.get(j), seen)) {
      owner.set(j, t)
      return true
    }
    return false
  })
  return [...trees].every(t => tryTree(t, new Set()))
}

/** Rows and columns with the wrong count, and tents that touch. */
export function check(p, tents) {
  const rows = Array(N).fill(0), cols = Array(N).fill(0), touching = new Set()
  for (const i of tents) {
    rows[Math.floor(i / N)]++
    cols[i % N]++
    if (ring(i).some(j => tents.has(j))) touching.add(i)
  }
  return { rows, cols, touching }
}

export function solved(p, tents) {
  const { rows, cols, touching } = check(p, tents)
  return !touching.size && rows.every((n, r) => n === p.rows[r]) && cols.every((n, c) => n === p.cols[c]) && [...tents].every(i => !p.trees.has(i)) && paired(p.trees, tents)
}

export class CampOut extends Solo {
  get unit() { return 'time' }
  get hint() { return 'A tent beside every tree · tents never touch · numbers count tents' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 50) / N, (a.h - 70) / (N + 0.6)))
    this.ox = Math.round(this.w / 2 - (N * this.k) / 2 + 16)
    this.oy = Math.round(a.y + 44)
    this.p = makeCamp()
    this.tents = new Set()
    this.grass = new Set()
    this.done = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'forest') }

  touchDown(id, x, y) {
    if (this.done) return
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k)
    if (c < 0 || c >= N || r < 0 || r >= N) return
    const i = r * N + c
    if (this.p.trees.has(i)) return buzz(4)
    if (this.tents.has(i)) {
      this.tents.delete(i)
      this.grass.add(i)
    } else if (this.grass.has(i)) this.grass.delete(i)
    else this.tents.add(i)
    sfx(this.tents.has(i) ? 'tap' : 'tick')
    buzz(6)
    if (!solved(this.p, this.tents)) return
    this.done = true
    this.stopped = this.time
    this.confetti(this.w / 2, this.oy + 100, [C.yellow, C.white, '#6CCB5F'], 50)
    this.say('Happy campers!', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.8 })
    sfx('cheer')
    this.after(1.4, () => this.finish(Math.round(this.elapsed)))
  }

  draw(ctx) {
    const k = this.k, { rows, cols, touching } = check(this.p, this.tents)
    for (let i = 0; i < N * N; i++) {
      const c = i % N, r = Math.floor(i / N), x = this.ox + c * k, y = this.oy + r * k
      const tree = this.p.trees.has(i), tent = this.tents.has(i), grass = this.grass.has(i)
      tile(ctx, x + 2, y + 2, k - 4, k - 8, grass ? '#8DD161' : (c + r) % 2 ? '#E8F2D0' : '#F2F7E2', { r: 8, depth: 3, line: 2.5 })
      if (tree) label(ctx, '🌳', x + k / 2, y + k / 2 - 3, k * 0.62, { outline: null })
      else if (tent) label(ctx, '⛺', x + k / 2, y + k / 2 - 3, k * 0.58, { outline: null, alpha: touching.has(i) ? 0.55 : 1 })
      if (tent && touching.has(i)) {
        ctx.lineWidth = 3
        ctx.strokeStyle = '#E8303F'
        ctx.strokeRect(x + 5, y + 5, k - 10, k - 14)
      }
    }
    // The counts: white while short, green when right, red when over.
    const tint = (have, want) => (have === want ? '#8FE0A8' : have > want ? '#FF7A85' : C.white)
    for (let r = 0; r < N; r++) label(ctx, `${this.p.rows[r]}`, this.ox - 18, this.oy + (r + 0.5) * k - 3, 20, { fill: tint(rows[r], this.p.rows[r]) })
    for (let c = 0; c < N; c++) label(ctx, `${this.p.cols[c]}`, this.ox + (c + 0.5) * k, this.oy - 20, 20, { fill: tint(cols[c], this.p.cols[c]) })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['TENTS', `${this.tents.size}/${this.p.trees.size}`] })
  }
}
