// Pipe Turn: tap a tile to turn its pipe. Join every pipe to the tap, with no open ends, so the water reaches every
// flower. One way only, and the clock is running.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'
import { maze } from '../rules/maze.js'

const COLS = 5, ROWS = 7
/** Openings as bits: up 1, right 2, down 4, left 8. */
const turn = m => ((m << 1) | (m >> 3)) & 15
const STEP = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]]

export function make(random = Math.random) {
  const open = maze(COLS, ROWS, random), solved = []
  for (let i = 0; i < COLS * ROWS; i++) {
    let m = 0
    for (const [dx, dy, bit] of STEP) if (open[i].has(i + dx + dy * COLS) && (dx === 0 || Math.floor((i + dx) / COLS) === Math.floor(i / COLS))) m |= bit
    solved.push(m)
  }
  return solved
}

export class PipeTurn extends Solo {
  get hint() { return 'Tap to turn a pipe · join them all to the tap' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min((a.w - 20) / COLS, (a.h - 60) / ROWS))
    this.gx = Math.round(this.w / 2 - (COLS * this.cell) / 2)
    this.gy = Math.round(a.y + 40 + (a.h - 60 - ROWS * this.cell) / 2)
    this.source = Math.floor(COLS / 2)
    const solved = make()
    // Scramble every tile; straight pipes only have two looks.
    this.tiles = solved.map(m => {
      let k = Math.floor(Math.random() * 4), t = m
      while (k--) t = turn(t)
      return { m: t, spin: 0 }
    })
    if (this.tiles.every((t, i) => t.m === solved[i])) this.tiles[0].m = turn(this.tiles[0].m)
    this.wet = this.flow()
  }

  /** Cells the water reaches from the tap, through openings that meet. */
  flow() {
    const wet = new Set([this.source]), q = [this.source]
    while (q.length) {
      const i = q.shift(), x = i % COLS, y = Math.floor(i / COLS)
      for (const [dx, dy, bit, back] of STEP) {
        const nx = x + dx, ny = y + dy, n = ny * COLS + nx
        if (!(this.tiles[i].m & bit) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || wet.has(n) || !(this.tiles[n].m & back)) continue
        wet.add(n)
        q.push(n)
      }
    }
    return wet
  }

  done() {
    if (this.wet.size < COLS * ROWS) return false
    return this.tiles.every((t, i) => STEP.every(([dx, dy, bit, back]) => {
      if (!(t.m & bit)) return true
      const nx = i % COLS + dx, ny = Math.floor(i / COLS) + dy
      return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && this.tiles[ny * COLS + nx].m & back
    }))
  }

  touchDown(id, x, y) {
    const cx = Math.floor((x - this.gx) / this.cell), cy = Math.floor((y - this.gy) / this.cell)
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return
    const t = this.tiles[cy * COLS + cx], was = this.wet.size
    t.m = turn(t.m)
    t.spin = this.time
    this.wet = this.flow()
    sfx(this.wet.size > was ? 'splash' : 'tick')
    buzz(8)
    if (this.done()) {
      this.live = false
      this.stopped = this.time
      this.bloom = this.time
      this.confetti(this.w / 2, this.gy + (ROWS * this.cell) / 2, [C.yellow, C.white, '#FF9EB8', '#4FB4FF'], 44)
      this.say('All watered!', this.w / 2, this.h / 2, { size: 40, color: C.yellow, hold: 0.6 })
      this.after(1.2, () => this.finish(Math.round(this.elapsed)))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'garden')
    const W = COLS * this.cell, H = ROWS * this.cell
    box(ctx, this.gx - 12, this.gy - 4, W + 24, H + 24, 'rgba(36,33,59,0.3)', { r: 18 })
    box(ctx, this.gx - 12, this.gy - 12, W + 24, H + 24, '#B4773F', { stroke: C.ink, line: 4, r: 18 })
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = this.gx + (i % COLS) * this.cell, y = this.gy + Math.floor(i / COLS) * this.cell
      box(ctx, x + 2, y + 2, this.cell - 4, this.cell - 4, (i + Math.floor(i / COLS)) % 2 ? '#7A5032' : '#86593A', { r: 8 })
    }
    // The tap above the first pipe.
    const sx = this.gx + (this.source + 0.5) * this.cell, sy = this.gy - 12
    box(ctx, sx - 12, sy - 38, 24, 34, '#9AA3B5', { stroke: C.ink, line: 3, r: 6 })
    box(ctx, sx - 26, sy - 46, 52, 12, '#C9D1E0', { stroke: C.ink, line: 3, r: 6 })
    circle(ctx, sx, sy - 52, 9)
    ctx.fillStyle = C.red
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    const c = this.cell, bloom = this.bloom ? Math.min(1, (this.time - this.bloom) / 0.4) : 0
    this.tiles.forEach((t, i) => {
      const x = this.gx + (i % COLS + 0.5) * c, y = this.gy + (Math.floor(i / COLS) + 0.5) * c
      const wet = this.wet.has(i), k = Math.min(1, (this.time - t.spin) / 0.12)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-(1 - k) * Math.PI / 2)
      const ends = STEP.filter(([, , bit]) => t.m & bit)
      for (const [w, color] of [[c * 0.34 + 6, C.ink], [c * 0.34, wet ? '#4FB4FF' : '#C9C3D3'], [c * 0.1, wet ? '#BDE6FF' : '#E8E4EE']]) {
        ctx.beginPath()
        for (const [dx, dy] of ends) {
          ctx.moveTo(0, 0)
          ctx.lineTo(dx * c * 0.5, dy * c * 0.5)
        }
        ctx.lineWidth = w
        ctx.lineCap = ends.length === 1 ? 'round' : 'butt'
        ctx.strokeStyle = color
        ctx.stroke()
        circle(ctx, 0, 0, w / 2)
        ctx.fillStyle = color
        ctx.fill()
      }
      ctx.restore()
      // Dead ends grow a flower that opens once it gets water.
      if (ends.length === 1 && i !== this.source) {
        const open = wet ? 1 : 0.75, petals = ['#FF9EB8', '#FFC93D', '#B98CFF', '#FF8F3A'][i % 4]
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2 + this.time * (wet ? 0.6 : 0)
          ctx.beginPath()
          ctx.ellipse(x + Math.cos(a) * c * 0.17 * open, y + Math.sin(a) * c * 0.17 * open, c * 0.12 * open, c * 0.08 * open, a, 0, Math.PI * 2)
          ctx.fillStyle = wet ? petals : '#A69CB5'
          ctx.fill()
          ctx.lineWidth = 2
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        circle(ctx, x, y, c * 0.13)
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.stroke()
        if (wet) face(ctx, x, y + 1, c * 0.2, { blink: (this.time + i) % 4 > 3.85 })
      }
      if (bloom) {
        ctx.globalAlpha = 0.5 * (1 - bloom)
        box(ctx, x - c / 2, y - c / 2, c, c, C.white, { r: 8 })
        ctx.globalAlpha = 1
      }
    })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['WATER', `${this.wet.size}/${COLS * ROWS}`] })
  }
}
