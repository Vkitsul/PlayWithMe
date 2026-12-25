// Knight Hop: the blob hops like a chess knight, two squares one way and one to the side. Visit every square of the
// board exactly once. Tap any square to start; Undo takes hops back. As fast as you can.

import { buzz, sfx } from '../engine.js'
import { C, box, disc, horse, label, seg } from '../draw.js'
import { Solo, tile } from '../solo.js'

export const N = 6
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]

/** The squares a knight on `i` can reach. */
export const hops = i => JUMPS.map(([dc, dr]) => [i % N + dc, Math.floor(i / N) + dr]).filter(([c, r]) => c >= 0 && r >= 0 && c < N && r < N).map(([c, r]) => r * N + c)

export class KnightHop extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Hop like a chess knight · visit every square once' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min(a.w - 16, a.h - 150) / N)
    this.ox = this.w / 2 - (N * this.cell) / 2
    this.oy = a.y + Math.max(20, (a.h - 110 - N * this.cell) / 2)
    this.path = []
    this.jump = null
    this.done = false
    this.undoBtn = { x: this.w / 2 - 60, y: this.oy + N * this.cell + 28, w: 120, h: 46 }
  }

  at(i) { return { x: this.ox + (i % N + 0.5) * this.cell, y: this.oy + (Math.floor(i / N) + 0.5) * this.cell } }

  get open() {
    const p = this.path
    return p.length ? hops(p[p.length - 1]).filter(i => !p.includes(i)) : [...Array(N * N).keys()]
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'courtyard')
    const k = this.cell
    box(ctx, this.ox - 10, this.oy - 6, N * k + 20, N * k + 20, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, this.ox - 10, this.oy - 10, N * k + 20, N * k + 20, '#8A6A4A', { stroke: C.ink, line: 4, r: 18 })
  }

  touchDown(id, x, y) {
    if (this.done) return
    const u = this.undoBtn
    if (x >= u.x && x <= u.x + u.w && y >= u.y && y <= u.y + u.h) return this.undo()
    const c = Math.floor((x - this.ox) / this.cell), r = Math.floor((y - this.oy) / this.cell)
    if (c < 0 || r < 0 || c >= N || r >= N) return
    const i = r * N + c
    if (!this.open.includes(i)) return buzz(5)
    const from = this.path[this.path.length - 1]
    this.path.push(i)
    this.jump = from === undefined ? null : { from, t: this.time }
    sfx('tap')
    buzz(6)
    if (this.path.length === N * N) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + (N * this.cell) / 2, [C.yellow, C.white, C.blue], 50)
      this.say('Every square!', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.8 })
      return this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
    if (!this.open.length) {
      this.say('Stuck! Undo', this.w / 2, this.undoBtn.y - 14, { size: 24, hold: 0.4 })
      sfx('splat')
    }
  }

  undo() {
    if (!this.path.length) return
    this.path.pop()
    this.jump = null
    sfx('tick')
    buzz(5)
  }

  draw(ctx) {
    const k = this.cell, t = this.time, p = this.path, open = new Set(this.open), last = p[p.length - 1]
    for (let i = 0; i < N * N; i++) {
      const q = this.at(i), seen = p.indexOf(i), dark = (i + Math.floor(i / N)) % 2
      const fill = seen >= 0 ? (dark ? '#7FC97A' : '#9ADB93') : dark ? '#E8D3B0' : '#F6E6C8'
      tile(ctx, q.x - k / 2 + 2, q.y - k / 2 + 2, k - 4, k - 6, fill, { r: 8, depth: 3, line: 2.5 })
      if (seen >= 0 && i !== last) { const w = this.at(p[seen + 1] ?? i); if (w !== q) seg(ctx, q.x, q.y, w.x, w.y, 'rgba(255,255,255,0.16)', 3) }
      if (seen >= 0 && i !== last) label(ctx, `${seen + 1}`, q.x, q.y, k * 0.34, { fill: C.white })
      if (open.has(i) && p.length) {
        box(ctx, q.x - k * 0.14, q.y - k * 0.14 - 2, k * 0.28, k * 0.28, `rgba(255,201,61,${0.7 + 0.3 * Math.sin(t * 6 + i)})`, { stroke: C.ink, line: 2, r: k * 0.14 })
      }
    }
    if (last !== undefined) {
      let q = this.at(last), hop = 0
      if (this.jump) {
        const f = Math.min(1, (t - this.jump.t) / 0.22), a = this.at(this.jump.from)
        q = { x: a.x + (q.x - a.x) * f, y: a.y + (q.y - a.y) * f }
        hop = Math.sin(f * Math.PI) * k * 0.6
      }
      // The knight itself: it turns to face its jump, and hangs its head when it is stuck.
      const from = this.jump ? this.at(this.jump.from) : q, way = from.x > this.at(last).x ? -1 : 1, s = k / 58
      disc(ctx, q.x + 2, q.y + k * 0.14 + hop * 0.2, k * 0.32, 'rgba(36,33,59,0.3)', 0, false)
      ctx.save()
      ctx.translate(q.x, q.y - k * 0.06 - hop)
      ctx.rotate(open.size || this.done ? way * Math.sin(t * 2.4) * 0.04 : way * 0.4)
      ctx.scale(way * s, s * (this.done ? 1 + Math.abs(Math.sin(t * 8)) * 0.12 : 1))
      horse(ctx, C.blue)
      ctx.restore()
    } else label(ctx, 'Tap a square to start', this.w / 2, this.oy - 22, 18)
    const u = this.undoBtn
    tile(ctx, u.x, u.y, u.w, u.h, p.length ? C.cream : '#CFC9DA', { r: 23 })
    label(ctx, 'Undo', u.x + u.w / 2, u.y + u.h / 2, 20, { fill: C.ink, outline: null })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['LEFT', `${N * N - p.length}`] })
  }
}
