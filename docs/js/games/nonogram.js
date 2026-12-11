// Nonogram: the numbers beside each row and above each column are the runs of painted squares in it, in order.
// Paint the grid to match every clue and a little picture appears. Drag to paint a line; switch to X to mark
// squares that stay empty.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo } from '../solo.js'

const N = 8
const PICTURES = [
  ['heart', '#FF5A6B', ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........']],
  ['star', '#FFC93D', ['...##...', '...##...', '########', '.######.', '..####..', '.######.', '.##..##.', '##....##']],
  ['cat', '#FF8F3A', ['#......#', '##....##', '########', '#.####.#', '########', '###..###', '.######.', '..####..']],
  ['mushroom', '#E8404F', ['..####..', '.##..##.', '########', '#.####.#', '########', '..#..#..', '..#..#..', '..####..']],
  ['house', '#B98CFF', ['...##...', '..####..', '.######.', '########', '.#....#.', '.#.##.#.', '.#.##.#.', '.######.']],
  ['tree', '#3FA35A', ['...##...', '..####..', '.######.', '..####..', '.######.', '########', '...##...', '..####..']],
  ['ghost', '#8A5CC9', ['..####..', '.######.', '##.##.##', '########', '########', '########', '########', '#.#..#.#']],
  ['duck', '#F5B82E', ['..###...', '.##.#...', '.#####..', '..##....', '.######.', '########', '.######.', '..####..']],
  ['rocket', '#FF5A6B', ['...##...', '..####..', '..#..#..', '..####..', '..####..', '.######.', '##.##.##', '#..##..#']],
]

const runs = cells => {
  const out = []
  let n = 0
  for (const v of [...cells, 0]) {
    if (v) n++
    else if (n) {
      out.push(n)
      n = 0
    }
  }
  return out.length ? out : [0]
}

export class Nonogram extends Solo {
  get hint() { return 'Paint squares to match the numbers · drag to paint a line' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    const [name, color, rows] = PICTURES[Math.floor(Math.random() * PICTURES.length)]
    this.name = name
    this.color = color
    this.goal = rows.flatMap(r => [...r.padEnd(N, '.')].map(ch => (ch === '#' ? 1 : 0)))
    this.rowClues = [...Array(N).keys()].map(r => runs(this.goal.slice(r * N, r * N + N)))
    this.colClues = [...Array(N).keys()].map(c => runs([...Array(N).keys()].map(r => this.goal[r * N + c])))
    this.cells = Array(N * N).fill(0)
    const left = 78, top = 78
    this.cell = Math.floor(Math.min((a.w - left - 12) / N, (a.h - top - 90) / N))
    this.gx = Math.round(this.w / 2 - (N * this.cell - left) / 2)
    this.gy = Math.round(a.y + top + Math.max(0, (a.h - top - 90 - N * this.cell) / 2))
    this.cross = false
    this.toggle = { x: this.w / 2, y: this.gy + N * this.cell + 46 }
  }

  rowDone(r) { return runs(this.cells.slice(r * N, r * N + N).map(v => v === 1)).join() === this.rowClues[r].join() }
  colDone(c) { return runs([...Array(N).keys()].map(r => this.cells[r * N + c] === 1)).join() === this.colClues[c].join() }

  index(x, y) {
    const cx = Math.floor((x - this.gx) / this.cell), cy = Math.floor((y - this.gy) / this.cell)
    return cx >= 0 && cy >= 0 && cx < N && cy < N ? cy * N + cx : -1
  }

  touchDown(id, x, y) {
    if (Math.abs(x - this.toggle.x) < 80 && Math.abs(y - this.toggle.y) < 24) {
      this.cross = !this.cross
      return sfx('pop')
    }
    const i = this.index(x, y)
    if (i < 0) return
    const want = this.cross ? 2 : 1, to = this.cells[i] === want ? 0 : want
    // A drag paints the same way along the row or the column it started in.
    this.stroke = { id, start: i, to, axis: null }
    this.paint(i)
  }

  touchMove(id, x, y) {
    const s = this.stroke
    if (s?.id !== id) return
    let i = this.index(x, y)
    if (i < 0 || i === s.start) return
    s.axis ??= Math.floor(i / N) === Math.floor(s.start / N) ? 'row' : 'col'
    i = s.axis === 'row' ? Math.floor(s.start / N) * N + (i % N) : (Math.floor(i / N)) * N + (s.start % N)
    this.paint(i)
  }

  touchUp(id) { if (this.stroke?.id === id) this.stroke = null }

  paint(i) {
    if (this.cells[i] === this.stroke.to) return
    this.cells[i] = this.stroke.to
    this.painted = { i, t: this.time }
    sfx(this.stroke.to === 1 ? 'tap' : 'tick')
    buzz(6)
    const r = Math.floor(i / N), c = i % N
    if (this.rowDone(r) && this.colDone(c)) sfx('pop')
    if ([...Array(N).keys()].every(k => this.rowDone(k) && this.colDone(k))) {
      this.live = false
      this.stopped = this.time
      this.stroke = null
      this.reveal = this.time
      this.confetti(this.w / 2, this.gy + (N * this.cell) / 2, [this.color, C.yellow, C.white], 44)
      this.say(`A ${this.name}!`, this.w / 2, this.gy + N * this.cell + 46, { size: 40, color: C.yellow, hold: 0.8 })
      sfx('cheer')
      this.after(1.6, () => this.finish(Math.round(this.elapsed)))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'room', 'tables')
    const s = N * this.cell
    box(ctx, this.gx - 84, this.gy - 84, s + 94, s + 94, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, this.gx - 88, this.gy - 88, s + 96, s + 96, '#FFFDF7', { stroke: C.ink, line: 4, r: 16 })
  }

  draw(ctx) {
    const c = this.cell, s = N * c, rev = this.reveal ? Math.min(1, (this.time - this.reveal) / 0.5) : 0
    for (let k = 0; k < N; k++) {
      const rd = this.rowDone(k), cd = this.colDone(k)
      this.rowClues[k].forEach((n, j, all) => label(ctx, String(n), this.gx - 14 - (all.length - 1 - j) * 18, this.gy + (k + 0.5) * c + 1, 17, { fill: rd ? '#9A93A8' : C.ink, outline: null }))
      this.colClues[k].forEach((n, j, all) => label(ctx, String(n), this.gx + (k + 0.5) * c, this.gy - 14 - (all.length - 1 - j) * 18, 17, { fill: cd ? '#9A93A8' : C.ink, outline: null }))
    }
    for (let i = 0; i < N * N; i++) {
      const x = this.gx + (i % N) * c, y = this.gy + Math.floor(i / N) * c, v = this.cells[i]
      if (v === 1) {
        const pop = this.painted?.i === i ? 1 + 0.25 * Math.max(0, 1 - (this.time - this.painted.t) / 0.15) : 1
        const fill = rev ? this.color : '#3B3F7A'
        ctx.save()
        ctx.translate(x + c / 2, y + c / 2)
        ctx.scale(pop, pop)
        box(ctx, -c / 2 + 2, -c / 2 + 2, c - 4, c - 4, fill, { r: 5 })
        if (rev) box(ctx, -c / 2 + 5, -c / 2 + 4, c - 10, 4, 'rgba(255,255,255,0.45)', { r: 2 })
        ctx.restore()
      } else if (v === 2 && !rev) {
        ctx.strokeStyle = '#B5AEC2'
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(x + c * 0.3, y + c * 0.3)
        ctx.lineTo(x + c * 0.7, y + c * 0.7)
        ctx.moveTo(x + c * 0.7, y + c * 0.3)
        ctx.lineTo(x + c * 0.3, y + c * 0.7)
        ctx.stroke()
      }
    }
    ctx.strokeStyle = C.ink
    for (let k = 0; k <= N; k++) {
      ctx.lineWidth = k % 4 ? 1 : 2.5
      ctx.globalAlpha = (k % 4 ? 0.3 : 1) * (1 - rev)
      ctx.beginPath()
      ctx.moveTo(this.gx, this.gy + k * c)
      ctx.lineTo(this.gx + s, this.gy + k * c)
      ctx.moveTo(this.gx + k * c, this.gy)
      ctx.lineTo(this.gx + k * c, this.gy + s)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    if (!this.reveal) {
      const t = this.toggle
      box(ctx, t.x - 80, t.y - 20, 160, 44, C.ink, { r: 22 })
      box(ctx, t.x - 80, t.y - 23, 160, 44, C.cream, { stroke: C.ink, line: 3, r: 22 })
      box(ctx, t.x - 78 + (this.cross ? 78 : 0), t.y - 21, 78, 40, this.cross ? '#9A93A8' : '#3B3F7A', { stroke: C.ink, line: 2, r: 20 })
      label(ctx, 'Paint', t.x - 39, t.y - 1, 17, { fill: this.cross ? C.ink : C.white, outline: this.cross ? null : C.ink })
      label(ctx, 'X', t.x + 39, t.y - 1, 19, { fill: this.cross ? C.white : C.ink, outline: this.cross ? C.ink : null })
    }
    this.drawHud(ctx, this.clock, { title: 'TIME' })
  }
}
