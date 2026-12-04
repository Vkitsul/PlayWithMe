// Block Garden: drag the three pieces onto the 8 by 8 bed. A full row or column clears and blooms.
// The run ends when none of the pieces left fits anywhere.

import { buzz, sfx } from '../engine.js'
import { C, box } from '../draw.js'
import { Solo, tile, face } from '../solo.js'

const N = 8
const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A', '#FF9EB8']
/** Pieces as lists of [column, row]. */
const SHAPES = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [1, 2]], [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
]
const size = cells => [Math.max(...cells.map(c => c[0])) + 1, Math.max(...cells.map(c => c[1])) + 1]

export class BlockGarden extends Solo {
  get hint() { return 'Drag the pieces onto the bed · fill a row or a column to clear it' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min((a.w - 20) / N, (a.h * 0.64) / N))
    this.bx = Math.round(this.w / 2 - (this.cell * N) / 2)
    this.by = Math.round(a.y + 14)
    this.trayY = this.by + this.cell * N + 22
    this.trayH = a.y + a.h - this.trayY
    this.grid = Array.from({ length: N * N }, () => null)
    this.score = 0
    this.streak = 0
    this.blooms = []
    this.deal()
  }

  /** Three new pieces; the first deal never starts with three hard ones. */
  deal() {
    const pick = () => SHAPES[Math.floor(Math.random() * SHAPES.length)]
    this.tray = [0, 1, 2].map(i => ({ cells: pick(), color: COLORS[Math.floor(Math.random() * COLORS.length)], slot: i, in: this.time + i * 0.08 }))
  }

  slot(i) { return { x: this.w * (0.5 + (i - 1) * 0.31), y: this.trayY + this.trayH / 2 } }

  fits(cells, cx, cy) {
    return cells.every(([x, y]) => cx + x >= 0 && cy + y >= 0 && cx + x < N && cy + y < N && !this.grid[(cy + y) * N + cx + x])
  }

  fitsAnywhere(cells) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (this.fits(cells, x, y)) return true
    return false
  }

  /** Rows and columns that would be full with `extra` cells added. */
  lines(extra = []) {
    const full = new Set(extra), rows = [], cols = []
    for (let i = 0; i < N * N; i++) if (this.grid[i]) full.add(i)
    for (let k = 0; k < N; k++) {
      if ([...Array(N).keys()].every(x => full.has(k * N + x))) rows.push(k)
      if ([...Array(N).keys()].every(y => full.has(y * N + k))) cols.push(k)
    }
    return { rows, cols }
  }

  /** Where the dragged piece would land: its top-left cell, or null. */
  target() {
    const d = this.drag
    if (!d) return null
    const [sw, sh] = size(d.piece.cells)
    const cx = Math.round((d.x - this.bx) / this.cell - sw / 2), cy = Math.round((d.y - this.by) / this.cell - sh / 2)
    return this.fits(d.piece.cells, cx, cy) ? { cx, cy } : null
  }

  touchDown(id, x, y) {
    if (this.drag || this.over) return
    for (const p of this.tray) {
      if (!p) continue
      const s = this.slot(p.slot)
      if (Math.abs(x - s.x) < this.w * 0.15 && Math.abs(y - s.y) < this.trayH / 2 + 10) {
        this.drag = { id, piece: p, x, y: y - 80, fx: x, fy: y }
        sfx('tick')
        return
      }
    }
  }

  touchMove(id, x, y) {
    if (this.drag?.id !== id) return
    this.drag.x = x
    this.drag.y = y - 80
  }

  touchUp(id) {
    if (this.drag?.id !== id) return
    const t = this.target(), p = this.drag.piece
    this.drag = null
    if (!t) return sfx('tap')
    this.place(p, t.cx, t.cy)
  }

  place(p, cx, cy) {
    const cells = p.cells.map(([x, y]) => (cy + y) * N + cx + x)
    for (const i of cells) this.grid[i] = { color: p.color, at: this.time }
    this.tray[p.slot] = null
    this.score += cells.length
    buzz(12)
    const { rows, cols } = this.lines()
    const n = rows.length + cols.length
    if (n) {
      this.streak++
      const gain = 10 * n * n * (1 + Math.min(this.streak - 1, 4) * 0.5)
      this.score += Math.round(gain)
      const gone = new Set()
      for (const r of rows) for (let x = 0; x < N; x++) gone.add(r * N + x)
      for (const c of cols) for (let y = 0; y < N; y++) gone.add(y * N + c)
      let k = 0
      for (const i of gone) {
        const g = this.grid[i], x = this.bx + (i % N + 0.5) * this.cell, y = this.by + (Math.floor(i / N) + 0.5) * this.cell
        this.blooms.push({ x, y, color: g.color, t: this.time + (k++ % N) * 0.03 })
        this.grid[i] = null
      }
      const mid = { x: this.bx + this.cell * N / 2, y: this.by + this.cell * N / 2 }
      this.confetti(mid.x, mid.y, [C.yellow, C.white, '#8FE0A8', '#FF9EB8'], 14 + n * 8)
      this.shake(3 + n * 2)
      sfx(n > 1 ? 'cheer' : 'pop')
      buzz(25)
      const words = ['', 'Nice!', 'Great!', 'Super!', 'Amazing!']
      this.say(this.streak > 1 ? `Combo ×${this.streak}` : words[Math.min(n, 4)], mid.x, mid.y, { size: 38, color: C.yellow, hold: 0.4 })
    } else this.streak = 0
    this.bumpHud()
    if (this.tray.every(t => !t)) this.deal()
    if (!this.tray.some(t => t && this.fitsAnywhere(t.cells))) {
      this.say('No room left', this.w / 2, this.by + this.cell * N / 2, { size: 34, hold: 0.8 })
      this.after(1, () => this.finish(this.score))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'garden')
    const s = this.cell * N
    // A wooden planter full of soil.
    box(ctx, this.bx - 14, this.by - 8, s + 28, s + 28, 'rgba(36,33,59,0.3)', { r: 20 })
    box(ctx, this.bx - 14, this.by - 14, s + 28, s + 28, '#B4773F', { stroke: C.ink, line: 4, r: 20 })
    for (let k = 1; k < 4; k++) box(ctx, this.bx - 10, this.by - 14 + (k * (s + 28)) / 4, s + 20, 2, 'rgba(80,40,10,0.25)')
    box(ctx, this.bx - 3, this.by - 3, s + 6, s + 6, '#6B4428', { stroke: C.ink, line: 3, r: 10 })
    for (let i = 0; i < N * N; i++) {
      const x = this.bx + (i % N) * this.cell, y = this.by + Math.floor(i / N) * this.cell
      box(ctx, x + 2, y + 2, this.cell - 4, this.cell - 4, (i + Math.floor(i / N)) % 2 ? '#7A5032' : '#83573A', { r: 6 })
    }
    // The tray.
    box(ctx, this.field.x + 6, this.trayY - 6, this.field.w - 12, this.trayH + 2, 'rgba(255,255,255,0.35)', { stroke: 'rgba(36,33,59,0.25)', line: 3, r: 24 })
  }

  drawPiece(ctx, p, x, y, c, alpha = 1) {
    const [sw, sh] = size(p.cells)
    ctx.save()
    ctx.globalAlpha = alpha
    for (const [cx, cy] of p.cells) tile(ctx, x + (cx - sw / 2) * c + 1, y + (cy - sh / 2) * c + 1, c - 2, c - 2, p.color, { r: c * 0.2, depth: c * 0.1, line: c > 20 ? 3 : 2 })
    if (c > 20) {
      const [fx, fy] = p.cells[0]
      face(ctx, x + (fx - sw / 2 + 0.5) * c, y + (fy - sh / 2 + 0.55) * c, c * 0.62, { blink: (this.time + p.slot) % 4 > 3.85 })
    }
    ctx.restore()
  }

  draw(ctx) {
    const c = this.cell, t = this.target()
    const preview = t ? this.drag.piece.cells.map(([x, y]) => (t.cy + y) * N + t.cx + x) : []
    const glow = t ? this.lines(preview) : { rows: [], cols: [] }
    for (let i = 0; i < N * N; i++) {
      const g = this.grid[i], x = this.bx + (i % N) * c, y = this.by + Math.floor(i / N) * c
      const lit = glow.rows.includes(Math.floor(i / N)) || glow.cols.includes(i % N)
      if (g) {
        const k = Math.min(1, (this.time - g.at) / 0.15), s = 0.7 + 0.3 * k
        ctx.save()
        ctx.translate(x + c / 2, y + c / 2)
        ctx.scale(s, s)
        tile(ctx, -c / 2 + 1, -c / 2 + 1, c - 2, c - 2, lit ? '#FFF6D0' : g.color, { r: c * 0.2, depth: c * 0.1 })
        ctx.restore()
      } else if (preview.includes(i)) box(ctx, x + 3, y + 3, c - 6, c - 6, 'rgba(255,255,255,0.45)', { stroke: C.white, line: 2, r: 7 })
      else if (lit) box(ctx, x + 3, y + 3, c - 6, c - 6, 'rgba(255,240,180,0.35)', { r: 7 })
    }
    // Cleared cells turn into flowers that open and fade.
    this.blooms = this.blooms.filter(b => this.time - b.t < 0.7)
    for (const b of this.blooms) {
      const k = (this.time - b.t) / 0.7
      if (k < 0) continue
      ctx.save()
      ctx.translate(b.x, b.y - k * 16)
      ctx.rotate(k * 2)
      ctx.globalAlpha = 1 - k * k
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2
        ctx.beginPath()
        ctx.ellipse(Math.cos(a) * c * 0.22 * (0.5 + k), Math.sin(a) * c * 0.22 * (0.5 + k), c * 0.2, c * 0.13, a, 0, Math.PI * 2)
        ctx.fillStyle = b.color
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(0, 0, c * 0.14, 0, Math.PI * 2)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    for (const p of this.tray) {
      if (!p || p === this.drag?.piece) continue
      const s = this.slot(p.slot), k = Math.min(1, Math.max(0, (this.time - p.in) / 0.25)), fits = this.fitsAnywhere(p.cells)
      const [sw, sh] = size(p.cells), small = Math.min(c * 0.62, (this.w * 0.27) / sw, (this.trayH - 18) / sh)
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.scale(k, k)
      this.drawPiece(ctx, p, 0, 0, small, fits ? 1 : 0.35)
      ctx.restore()
    }
    if (this.drag) this.drawPiece(ctx, this.drag.piece, this.drag.x, this.drag.y, c)
    this.drawHud(ctx, this.score)
  }
}
