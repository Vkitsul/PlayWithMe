// Box Split: cut the grid into rectangles so each holds exactly one number, and that number is how many squares the
// rectangle covers. Drag from corner to corner to draw a box; tap a box to rub it out.

import { buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'
import { Solo } from '../solo.js'

export const COLS = 6, ROWS = 8
const TINTS = ['#FFB3C7', '#FFD98A', '#A8E0A0', '#9FD3F5', '#C9B3F5', '#FFC59E', '#9EE6D8', '#F5B3E6']

/** A grid cut into rectangles of 2 to 8 squares (rarely 1), each with its size written in one square. */
export function makeSplit(random = Math.random) {
  const owner = Array(COLS * ROWS).fill(-1), rects = []
  for (let i = 0; i < COLS * ROWS; i++) {
    if (owner[i] >= 0) continue
    const c = i % COLS, r = Math.floor(i / COLS), options = []
    for (let w = 1; c + w <= COLS; w++) {
      if (owner[r * COLS + c + w - 1] >= 0) break
      for (let h = 1; r + h <= ROWS; h++) {
        let free = true
        for (let x = 0; x < w; x++) if (owner[(r + h - 1) * COLS + c + x] >= 0) free = false
        if (!free) break
        if (w * h >= 2 && w * h <= 8) options.push({ c, r, w, h })
      }
    }
    const pick = options.length ? options[Math.floor(random() * options.length)] : { c, r, w: 1, h: 1 }
    for (let y = 0; y < pick.h; y++) for (let x = 0; x < pick.w; x++) owner[(pick.r + y) * COLS + pick.c + x] = rects.length
    rects.push(pick)
  }
  const clues = new Map(rects.map(o => [(o.r + Math.floor(random() * o.h)) * COLS + o.c + Math.floor(random() * o.w), o.w * o.h]))
  return { rects, clues }
}

const cells = o => Array.from({ length: o.w * o.h }, (_, k) => (o.r + Math.floor(k / o.w)) * COLS + o.c + (k % o.w))
/** A box is right when it holds exactly one number and that number is its size. */
export const fits = (clues, o) => { const n = cells(o).filter(i => clues.has(i)); return n.length === 1 && clues.get(n[0]) === o.w * o.h }
/** Solved when the boxes cover every square once and each one fits. */
export const solved = (clues, boxes) => boxes.reduce((n, o) => n + o.w * o.h, 0) === COLS * ROWS && boxes.every(o => fits(clues, o))

export class BoxSplit extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Drag corner to corner to draw a box · tap a box to remove it' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 20) / COLS, (a.h - 70) / ROWS))
    this.ox = Math.round(this.w / 2 - (COLS * this.k) / 2)
    this.oy = Math.round(a.y + 10)
    this.p = makeSplit()
    this.boxes = []
    this.drag = null
    this.done = false
  }

  cellAt(x, y) {
    const c = Math.floor((x - this.ox) / this.k), r = Math.floor((y - this.oy) / this.k)
    return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : { c, r }
  }

  rect(a, b) { return { c: Math.min(a.c, b.c), r: Math.min(a.r, b.r), w: Math.abs(a.c - b.c) + 1, h: Math.abs(a.r - b.r) + 1 } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'courtyard')
    const k = this.k
    box(ctx, this.ox - 8, this.oy - 4, COLS * k + 16, ROWS * k + 16, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, this.ox - 8, this.oy - 8, COLS * k + 16, ROWS * k + 16, '#F4E6CC', { stroke: C.ink, line: 4, r: 16 })
    // A quilt to be pieced together: linen backing with a running stitch along its hem.
    ctx.setLineDash([7, 6])
    box(ctx, this.ox - 3, this.oy - 3, COLS * k + 6, ROWS * k + 6, null, { stroke: '#D09A6A', line: 2.5, r: 12 })
    ctx.setLineDash([])
    for (let i = 0; i <= COLS; i++) box(ctx, this.ox + i * k - 1, this.oy, 2, ROWS * k, 'rgba(36,33,59,0.15)')
    for (let i = 0; i <= ROWS; i++) box(ctx, this.ox, this.oy + i * k - 1, COLS * k, 2, 'rgba(36,33,59,0.15)')
  }

  touchDown(id, x, y) {
    if (this.done) return
    const at = this.cellAt(x, y)
    if (at) this.drag = { id, from: at, to: at }
  }

  touchMove(id, x, y) {
    if (this.drag?.id !== id) return
    const at = this.cellAt(Math.max(this.ox, Math.min(this.ox + COLS * this.k - 1, x)), Math.max(this.oy, Math.min(this.oy + ROWS * this.k - 1, y)))
    if (at) this.drag.to = at
  }

  touchUp(id) {
    const d = this.drag
    if (d?.id !== id) return
    this.drag = null
    const o = this.rect(d.from, d.to), inBox = b => d.from.c >= b.c && d.from.c < b.c + b.w && d.from.r >= b.r && d.from.r < b.r + b.h
    const hit = this.boxes.find(inBox)
    // A tap on a box rubs it out; any other tap or drag draws, replacing what it covers.
    if (hit && o.w * o.h === 1) {
      this.boxes = this.boxes.filter(b => b !== hit)
      return sfx('tick')
    }
    const overlaps = b => b.c < o.c + o.w && o.c < b.c + b.w && b.r < o.r + o.h && o.r < b.r + b.h
    this.boxes = this.boxes.filter(b => !overlaps(b))
    o.tint = TINTS[(o.c * 3 + o.r * 5) % TINTS.length]
    this.boxes.push(o)
    sfx(fits(this.p.clues, o) ? 'pop' : 'tap')
    buzz(6)
    if (solved(this.p.clues, this.boxes)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.oy + (ROWS * this.k) / 2, TINTS, 50)
      this.say('All boxed!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  /** A patch of printed cloth, stitched down all round; it puffs up as it is sewn on. */
  patch(ctx, o, x, y, w, h) {
    const kind = (o.c + o.r * 2 + o.w) % 4
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8)
    ctx.clip()
    if (kind === 0) for (let a = 9; a < w; a += 18) for (let b = 9; b < h; b += 18) disc(ctx, x + a, y + b, 3.4, 'rgba(255,255,255,0.65)', 0, false)
    else if (kind === 1) for (let a = -h; a < w; a += 15) seg(ctx, x + a, y + h, x + a + h, y, 'rgba(255,255,255,0.42)', 5)
    else if (kind === 2) {
      for (let a = 10; a < w; a += 20) seg(ctx, x + a, y, x + a, y + h, 'rgba(255,255,255,0.4)', 7)
      for (let b = 10; b < h; b += 20) seg(ctx, x, y + b, x + w, y + b, 'rgba(255,255,255,0.4)', 7)
    } else for (let a = 11; a < w; a += 22) for (let b = 11; b < h; b += 22) {
      for (let n = 0; n < 4; n++) disc(ctx, x + a + Math.cos(n * 1.571) * 3.6, y + b + Math.sin(n * 1.571) * 3.6, 3, 'rgba(255,255,255,0.75)', 0, false)
      disc(ctx, x + a, y + b, 2.2, '#FFC93D', 0, false)
    }
    seg(ctx, x + 6, y + 4, x + w - 6, y + 4, 'rgba(255,255,255,0.55)', 4)
    seg(ctx, x + 6, y + h - 4, x + w - 6, y + h - 4, 'rgba(36,33,59,0.18)', 5)
    ctx.restore()
    ctx.setLineDash([6, 5])
    box(ctx, x + 6, y + 6, w - 12, h - 12, null, { stroke: 'rgba(36,33,59,0.55)', line: 2, r: 6 })
    ctx.setLineDash([])
  }

  draw(ctx) {
    const k = this.k, { clues } = this.p
    const shown = this.drag ? [...this.boxes, { ...this.rect(this.drag.from, this.drag.to), live: true }] : this.boxes
    for (const o of shown) {
      const ok = fits(clues, o), x = this.ox + o.c * k + 3, y = this.oy + o.r * k + 3
      box(ctx, x, y, o.w * k - 6, o.h * k - 6, o.live ? 'rgba(79,180,255,0.25)' : ok ? o.tint : 'rgba(255,255,255,0.6)', { stroke: o.live ? C.blue : ok ? C.ink : '#FF5A6B', line: 3, r: 10 })
      if (ok && !o.live) this.patch(ctx, o, x, y, o.w * k - 6, o.h * k - 6)
      if (o.live) label(ctx, `${o.w * o.h}`, x + o.w * k - 18, y + 12, 14, { fill: C.blue })
    }
    for (const [i, n] of clues) {
      const x = this.ox + (i % COLS + 0.5) * k, y = this.oy + (Math.floor(i / COLS) + 0.5) * k
      // Each number is sewn on as a button.
      disc(ctx, x, y + 2, k * 0.33, 'rgba(36,33,59,0.25)', 0, false)
      disc(ctx, x, y, k * 0.33, '#FFFDF4', 2.5, false)
      label(ctx, `${n}`, x, y, k * 0.45, { fill: C.ink, outline: null })
    }
    const covered = this.boxes.reduce((n, o) => n + o.w * o.h, 0)
    label(ctx, `${COLS * ROWS - covered} squares left`, this.w / 2, this.oy + ROWS * k + 34, 17, { alpha: 0.9 })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['BOXES', `${this.boxes.filter(o => fits(clues, o)).length}/${clues.size}`] })
  }
}
