// Ice Slide: swipe and the blob slides across the ice until a rock stops it. Stop right on the star to clear the
// pond. Five ponds, each needing more moves; the score is all the moves you made.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, label } from '../draw.js'
import { Solo, tile } from '../solo.js'

export const COLS = 7, ROWS = 9
const LEVELS = 5, DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }

/** Where a slide from cell i in direction [dc, dr] stops. */
export function slide(rocks, i, [dc, dr]) {
  let c = i % COLS, r = Math.floor(i / COLS)
  for (;;) {
    const nc = c + dc, nr = r + dr
    if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || rocks.has(nr * COLS + nc)) return r * COLS + c
    c = nc
    r = nr
  }
}

/** Fewest slides from `from` to every cell where the blob can stop. */
export function depths(rocks, from) {
  const d = new Map([[from, 0]]), q = [from]
  while (q.length) {
    const i = q.shift()
    for (const dir of Object.values(DIRS)) {
      const j = slide(rocks, i, dir)
      if (!d.has(j)) {
        d.set(j, d.get(i) + 1)
        q.push(j)
      }
    }
  }
  return d
}

/** A pond whose star needs at least `need` slides (the best route is `par`). */
export function makePond(need, random = Math.random) {
  for (;;) {
    const rocks = new Set()
    for (let i = 0; i < COLS * ROWS; i++) if (random() < 0.17) rocks.add(i)
    const free = [...Array(COLS * ROWS).keys()].filter(i => !rocks.has(i)), start = free[Math.floor(random() * free.length)]
    const d = depths(rocks, start), far = [...d].filter(([, n]) => n >= need && n <= need + 2)
    if (!far.length) continue
    const [goal, par] = far[Math.floor(random() * far.length)]
    return { rocks, start, goal, par }
  }
}

export class IceSlide extends Solo {
  get unit() { return 'moves' }
  get hint() { return 'Swipe to slide · stop right on the star' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 20) / COLS, (a.h - 110) / ROWS))
    this.ox = this.w / 2 - (COLS * this.k) / 2
    this.oy = a.y + 16
    this.level = 0
    this.moves = 0
    this.resetBtn = { x: this.w / 2 - 70, y: this.oy + ROWS * this.k + 22, w: 140, h: 46 }
    this.next()
  }

  next() {
    this.level++
    this.pond = makePond(2 + this.level)
    this.pos = this.pond.start
    this.used = 0
    this.glide = null
    if (this.level > 1) this.paintBackground()
  }

  cell(i) { return { x: this.ox + (i % COLS + 0.5) * this.k, y: this.oy + (Math.floor(i / COLS) + 0.5) * this.k } }

  drawStatic(ctx) {
    this.backdrop(ctx, 'snow')
    const k = this.k
    box(ctx, this.ox - 8, this.oy - 4, COLS * k + 16, ROWS * k + 16, 'rgba(36,33,59,0.3)', { r: 18 })
    box(ctx, this.ox - 8, this.oy - 8, COLS * k + 16, ROWS * k + 16, '#BFE6FA', { stroke: C.ink, line: 4, r: 18 })
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = this.cell(i)
      if ((i % COLS + Math.floor(i / COLS)) % 2) box(ctx, p.x - k / 2, p.y - k / 2, k, k, 'rgba(255,255,255,0.35)', { r: 4 })
    }
    for (const i of this.pond.rocks) {
      const p = this.cell(i)
      tile(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 8, '#9C93AE', { r: k * 0.3, depth: 4 })
    }
  }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchUp(id, x, y) {
    const s = this.swipe
    this.swipe = null
    if (!s || s.id !== id) return
    const r = this.resetBtn
    if (Math.hypot(x - s.x, y - s.y) < 18) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && this.pos !== this.pond.start && !this.glide) {
        this.pos = this.pond.start
        sfx('tick')
      }
      return
    }
    if (this.glide || this.done) return
    const dx = x - s.x, dy = y - s.y
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : dy > 0 ? DIRS.down : DIRS.up
    const to = slide(this.pond.rocks, this.pos, dir)
    if (to === this.pos) return buzz(4)
    this.moves++
    this.used++
    this.bumpHud()
    const cells = Math.abs((to % COLS) - (this.pos % COLS)) + Math.abs(Math.floor(to / COLS) - Math.floor(this.pos / COLS))
    this.glide = { from: this.pos, to, t0: this.time, dur: 0.06 * cells + 0.08 }
    sfx('tap')
    this.after(this.glide.dur, () => {
      this.pos = to
      this.glide = null
      buzz(8)
      if (to === this.pond.goal) this.clear()
    })
  }

  clear() {
    const p = this.cell(this.pond.goal), perfect = this.used === this.pond.par
    this.confetti(p.x, p.y, [C.yellow, C.white, C.blue], perfect ? 30 : 16)
    this.say(perfect ? 'Perfect!' : 'Star!', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.5 })
    if (this.level >= LEVELS) {
      this.done = true
      this.stopped = this.time
      return this.after(1.4, () => this.finish(this.moves))
    }
    this.done = true
    this.after(1.1, () => {
      this.done = false
      this.next()
    })
  }

  draw(ctx) {
    const t = this.time, k = this.k, g = this.pond.goal, q = this.cell(g)
    // The star, slowly turning.
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(t * 0.8)
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? k * 0.17 : k * 0.38
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
    let p = this.cell(this.pos)
    if (this.glide) {
      const f = Math.min(1, (t - this.glide.t0) / this.glide.dur), a = this.cell(this.glide.from), b = this.cell(this.glide.to)
      p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
    }
    blob(ctx, p.x, p.y - 2, k * 0.36, C.blue, { mood: this.pos === g ? 'wow' : 'happy', blink: t % 3.4 > 3.28 })
    const r = this.resetBtn, can = this.pos !== this.pond.start
    tile(ctx, r.x, r.y, r.w, r.h, can ? C.cream : '#CFC9DA', { r: 23 })
    label(ctx, 'Restart', r.x + r.w / 2, r.y + r.h / 2, 19, { fill: C.ink, outline: null })
    label(ctx, `Best route ${this.pond.par} · you ${this.used}`, this.w / 2, r.y + r.h + 22, 15, { alpha: 0.9 })
    this.drawHud(ctx, this.moves, { title: 'MOVES', extra: ['POND', `${this.level}/${LEVELS}`] })
  }
}
