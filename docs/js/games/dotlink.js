// Dot Link, after the old number-link puzzles: join each pair of same-colored dots with a line. Lines cannot cross,
// and the board is solved only when every square is filled. Three boards, each a little bigger, against the clock.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'

const SIZES = [5, 6, 7]
const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A', '#2FC4C0', '#FF9EC4', '#A0784A', '#7A8CFF']

/** A puzzle on an n by n board: a random path through every square, cut into pieces; each piece's ends are dots.
 *  Returns the dot pairs and one answer (the pieces). */
export function makeLinks(n, random = Math.random) {
  const nb = i => [i % n > 0 && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * n - n && i + n].filter(v => v !== false)
  for (;;) {
    // Start from a snake through the rows, then twist it with many "backbite" moves.
    let path = []
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c))
    for (let k = 0; k < n * n * 40; k++) {
      if (random() < 0.5) path.reverse()
      const head = path[0], opts = nb(head).filter(v => v !== path[1])
      const v = opts[Math.floor(random() * opts.length)], i = path.indexOf(v)
      path = [...path.slice(0, i).reverse(), ...path.slice(i)]
    }
    const pieces = []
    let at = 0
    while (at < path.length) {
      const rest = path.length - at, len = rest <= 6 ? rest : 3 + Math.floor(random() * Math.min(n, rest - 3))
      pieces.push(path.slice(at, at + len))
      at += len
    }
    // Pieces shorter than three squares make dots side by side, which teach nothing.
    if (pieces.some(p => p.length < 3) || pieces.length > COLORS.length || pieces.length < n - 1) continue
    return { pairs: pieces.map(p => [p[0], p[p.length - 1]]), answer: pieces }
  }
}

export class DotLink extends Solo {
  get hint() { return 'Drag from a dot to its twin · fill every square' }
  get unit() { return 'time' }

  build() {
    this.board = 0
    this.next()
  }

  next() {
    const a = this.area, n = SIZES[this.board]
    this.n = n
    this.cell = Math.floor(Math.min((a.w - 24) / n, (a.h - 60) / n))
    this.gx = Math.round(this.w / 2 - (n * this.cell) / 2)
    this.gy = Math.round(a.y + (a.h - n * this.cell) / 2 - 10)
    Object.assign(this, makeLinks(n))
    this.dotAt = new Map(this.pairs.flatMap(([a, b], k) => [[a, k], [b, k]]))
    this.paths = this.pairs.map(() => [])
    this.drag = null
    this.solved = false
    this.shown = this.time
    this.paintBackground()
  }

  cellAt(x, y) {
    const c = Math.floor((x - this.gx) / this.cell), r = Math.floor((y - this.gy) / this.cell)
    return c < 0 || r < 0 || c >= this.n || r >= this.n ? null : r * this.n + c
  }

  center(i) { return { x: this.gx + (i % this.n + 0.5) * this.cell, y: this.gy + (Math.floor(i / this.n) + 0.5) * this.cell } }
  holder(i) { return this.paths.findIndex(p => p.includes(i)) }
  done(k) {
    const p = this.paths[k], [a, b] = this.pairs[k]
    return p.length > 1 && ((p[0] === a && p[p.length - 1] === b) || (p[0] === b && p[p.length - 1] === a))
  }

  touchDown(id, x, y) {
    const i = this.cellAt(x, y)
    if (i === null || this.solved || this.over) return
    const dot = this.dotAt.get(i)
    if (dot !== undefined) {
      this.paths[dot] = [i]
      this.drag = { id, k: dot }
    } else {
      const k = this.holder(i)
      if (k < 0) return
      this.paths[k] = this.paths[k].slice(0, this.paths[k].indexOf(i) + 1)
      this.drag = { id, k }
    }
    sfx('tick')
  }

  touchMove(id, x, y) {
    if (this.drag?.id !== id) return
    const target = this.cellAt(x, y)
    if (target === null) return
    // Walk one square at a time towards the finger, so quick strokes still draw every square.
    for (let guard = 0; guard < 20; guard++) {
      const p = this.paths[this.drag.k], last = p[p.length - 1]
      if (last === target) return
      const dc = (target % this.n) - (last % this.n), dr = Math.floor(target / this.n) - Math.floor(last / this.n)
      const step = Math.abs(dc) >= Math.abs(dr) ? last + Math.sign(dc) : last + Math.sign(dr) * this.n
      if (!this.extend(step)) return
    }
  }

  /** Adds square `i` to the line being drawn; false when the line cannot go there. */
  extend(i) {
    const k = this.drag.k, p = this.paths[k], dot = this.dotAt.get(i)
    if (p.length > 1 && p[p.length - 2] === i) {
      p.pop()
      return true
    }
    if (this.done(k)) return false
    if (dot !== undefined && dot !== k) return false
    if (dot === k && i === p[0]) return false
    const own = p.indexOf(i)
    if (own >= 0) {
      p.length = own + 1
      return true
    }
    // Drawing through another line cuts it back.
    const other = this.holder(i)
    if (other >= 0) {
      const q = this.paths[other]
      this.paths[other] = q.slice(0, q.indexOf(i))
      buzz(4)
    }
    p.push(i)
    if (this.done(k)) {
      sfx('pop')
      buzz(10)
    } else sfx('tick')
    return true
  }

  touchUp(id) {
    if (this.drag?.id !== id) return
    this.drag = null
    // A line that does not reach its twin keeps what was drawn, unless it is only the dot.
    for (const [k, p] of this.paths.entries()) if (p.length === 1 && !this.done(k)) this.paths[k] = []
    this.check()
  }

  check() {
    const n = this.n, filled = new Set(this.paths.flat())
    if (!this.paths.every((_, k) => this.done(k)) || filled.size !== n * n) {
      if (this.paths.every((_, k) => this.done(k))) this.say('Fill every square!', this.w / 2, this.gy + n * this.cell + 30, { size: 24, hold: 0.4 })
      return
    }
    this.solved = true
    this.confetti(this.w / 2, this.gy + (n * this.cell) / 2, [...COLORS.slice(0, 5), C.white], 44)
    sfx('cheer')
    if (this.board === SIZES.length - 1) {
      this.live = false
      this.stopped = this.time
      this.say('All linked!', this.w / 2, this.h / 2, { size: 44, color: C.yellow, hold: 0.6 })
      return this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
    this.say(`Board ${this.board + 1} done!`, this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.4 })
    this.after(1.2, () => {
      this.board++
      this.next()
    })
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'arcade')
    const { n, cell: s } = this
    box(ctx, this.gx - 10, this.gy - 4, n * s + 20, n * s + 20, 'rgba(0,0,0,0.35)', { r: 18 })
    box(ctx, this.gx - 10, this.gy - 10, n * s + 20, n * s + 20, '#2A2550', { stroke: C.ink, line: 4, r: 18 })
    for (let i = 0; i < n * n; i++) {
      const c = this.center(i)
      box(ctx, c.x - s / 2 + 2, c.y - s / 2 + 2, s - 4, s - 4, (i % n + Math.floor(i / n)) % 2 ? '#352F63' : '#3B356B', { r: 8 })
    }
  }

  draw(ctx) {
    const s = this.cell, t = this.time, grow = Math.min(1, (t - this.shown) / 0.3)
    this.paths.forEach((p, k) => {
      if (p.length) for (const i of p) {
        const c = this.center(i)
        box(ctx, c.x - s / 2 + 3, c.y - s / 2 + 3, s - 6, s - 6, COLORS[k] + '40', { r: 8 })
      }
      if (p.length < 2) return
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const [w, color] of [[s * 0.42, C.ink], [s * 0.3, COLORS[k]]]) {
        ctx.beginPath()
        p.forEach((i, j) => {
          const c = this.center(i)
          j ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)
        })
        ctx.lineWidth = w
        ctx.strokeStyle = color
        ctx.stroke()
      }
      ctx.restore()
    })
    this.pairs.forEach(([a, b], k) => {
      for (const i of [a, b]) {
        const c = this.center(i), r = s * 0.34 * grow * (this.done(k) ? 1 + Math.sin(t * 6 + k) * 0.04 : 1)
        circle(ctx, c.x, c.y + 2, r)
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.fill()
        circle(ctx, c.x, c.y, r)
        ctx.fillStyle = COLORS[k]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (r > 8) face(ctx, c.x, c.y + r * 0.05, r * 0.95, { mood: this.done(k) ? 'happy' : 'wow', blink: (t + k) % 4.2 > 4.08 })
      }
    })
    const filled = new Set(this.paths.flat()).size
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['BOARD', `${this.board + 1}/${SIZES.length}`] })
    box(ctx, this.gx, this.gy + this.n * s + 16, this.n * s, 8, 'rgba(255,255,255,0.15)', { r: 4 })
    box(ctx, this.gx, this.gy + this.n * s + 16, (this.n * s * filled) / (this.n * this.n), 8, C.yellow, { r: 4 })
  }
}
