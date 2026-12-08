// Word Hunt: eight words hide in the letters, across, down or slanting. Drag from the first letter to the last.
// Find them all as fast as you can.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

const COLS = 8, ROWS = 10, COUNT = 8
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]]
const PENS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A', '#2FC4C0', '#FF9EC4']
export const THEMES = {
  Animals: 'CAT DOG FROG BEAR LION TIGER PANDA KOALA ZEBRA HORSE MOUSE OTTER SNAKE EAGLE SHEEP GOAT DUCK OWL FOX WOLF',
  Food: 'BREAD APPLE PIZZA PASTA CHEESE MANGO GRAPE LEMON HONEY COOKIE CAKE SOUP RICE PEAR PLUM BERRY TOAST CANDY',
  Nature: 'RIVER CLOUD STORM OCEAN FOREST STONE FLOWER LEAF TREE RAIN SNOW WIND MOON STAR HILL LAKE SAND',
  Toys: 'KITE BALL DOLL BLOCKS ROBOT PUZZLE YOYO TRAIN DRUM CARDS DICE GAME SWING SLIDE TEDDY MARBLE',
  Sea: 'WHALE SHARK CORAL SHELL WAVE CRAB SQUID BOAT PEARL SEAL REEF TIDE FISH ANCHOR',
}

/** A grid with `COUNT` words of a theme hidden in it; each word keeps the squares it lies on. */
export function hide(theme, random = Math.random) {
  for (;;) {
    const grid = Array(COLS * ROWS).fill(''), placed = []
    const pool = shuffle(THEMES[theme].split(' '), random).slice(0, COUNT).sort((a, b) => b.length - a.length)
    for (const word of pool) {
      for (let tries = 0; tries < 200; tries++) {
        const [dc, dr] = DIRS[Math.floor(random() * DIRS.length)], c0 = Math.floor(random() * COLS), r0 = Math.floor(random() * ROWS)
        const cells = [...word].map((_, k) => [c0 + dc * k, r0 + dr * k])
        if (cells.some(([c, r]) => c < 0 || r < 0 || c >= COLS || r >= ROWS)) continue
        const idx = cells.map(([c, r]) => r * COLS + c)
        if (idx.some((i, k) => grid[i] && grid[i] !== word[k])) continue
        idx.forEach((i, k) => (grid[i] = word[k]))
        placed.push({ word, cells: idx })
        break
      }
    }
    if (placed.length < COUNT) continue
    const letters = 'AAABCDEEEEFGHIIIKLLMNNOOOPRRSSTTTUUWY'
    for (let i = 0; i < grid.length; i++) grid[i] ||= letters[Math.floor(random() * letters.length)]
    return { grid, words: placed }
  }
}

export class WordHunt extends Solo {
  get hint() { return 'Drag across a word, from its first letter to its last' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.theme = shuffle(Object.keys(THEMES))[0]
    Object.assign(this, hide(this.theme))
    this.found = new Map()
    this.cell = Math.floor(Math.min((a.w - 12) / COLS, (a.h - 140) / ROWS))
    this.gx = Math.round(this.w / 2 - (COLS * this.cell) / 2)
    this.gy = Math.round(a.y + 6)
    this.listY = this.gy + ROWS * this.cell + 26
    this.drag = null
  }

  cellAt(x, y) {
    const c = Math.floor((x - this.gx) / this.cell), r = Math.floor((y - this.gy) / this.cell)
    return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : r * COLS + c
  }

  center(i) { return { x: this.gx + (i % COLS + 0.5) * this.cell, y: this.gy + (Math.floor(i / COLS) + 0.5) * this.cell } }

  /** The squares from the start to the finger, snapped to the nearest of the eight directions. */
  line(from, x, y) {
    const a = this.center(from), dx = x - a.x, dy = y - a.y
    const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), sc = Math.round(Math.cos(ang * Math.PI / 4)), sr = Math.round(Math.sin(ang * Math.PI / 4))
    const n = Math.round(Math.max(Math.abs(dx), Math.abs(dy)) / this.cell)
    const out = [from]
    let c = from % COLS, r = Math.floor(from / COLS)
    for (let k = 0; k < n; k++) {
      c += sc
      r += sr
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) break
      out.push(r * COLS + c)
    }
    return out
  }

  touchDown(id, x, y) {
    const i = this.cellAt(x, y)
    if (i === null || this.over) return
    this.drag = { id, cells: [i] }
    sfx('tick')
  }

  touchMove(id, x, y) {
    if (this.drag?.id !== id) return
    const cells = this.line(this.drag.cells[0], x, y)
    if (cells.length !== this.drag.cells.length) buzz(3)
    this.drag.cells = cells
  }

  touchUp(id) {
    if (this.drag?.id !== id) return
    const cells = this.drag.cells
    this.drag = null
    const same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k])
    const hit = this.words.find(w => !this.found.has(w.word) && (same(w.cells, cells) || same([...w.cells].reverse(), cells)))
    if (!hit) {
      if (cells.length > 1) {
        this.miss = { cells, t: this.time }
        buzz(6)
      }
      return
    }
    this.found.set(hit.word, { pen: PENS[this.found.size % PENS.length], t: this.time })
    const m = this.center(hit.cells[Math.floor(hit.cells.length / 2)])
    this.confetti(m.x, m.y, [this.found.get(hit.word).pen, C.white, C.yellow], 14)
    sfx('pop')
    buzz(14)
    this.bumpHud()
    if (this.found.size === COUNT) {
      this.live = false
      this.stopped = this.time
      this.say('All found!', this.w / 2, this.h / 2, { size: 44, color: C.yellow, hold: 0.6 })
      sfx('cheer')
      this.after(1.3, () => this.finish(Math.round(this.elapsed)))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'room', 'tables')
    const s = this.cell
    box(ctx, this.gx - 10, this.gy - 4, COLS * s + 20, ROWS * s + 20, 'rgba(10,6,40,0.35)', { r: 16 })
    box(ctx, this.gx - 10, this.gy - 10, COLS * s + 20, ROWS * s + 20, '#FFFDF7', { stroke: C.ink, line: 4, r: 16 })
  }

  /** A rounded marker stroke over a run of squares. */
  pen(ctx, cells, color, alpha = 0.55) {
    const a = this.center(cells[0]), b = this.center(cells[cells.length - 1])
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.lineCap = 'round'
    ctx.lineWidth = this.cell * 0.78
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    const t = this.time, s = this.cell
    for (const w of this.words) if (this.found.has(w.word)) this.pen(ctx, w.cells, this.found.get(w.word).pen)
    if (this.miss && t - this.miss.t < 0.35) this.pen(ctx, this.miss.cells, '#9A93A8', 0.45 * (1 - (t - this.miss.t) / 0.35))
    if (this.drag) this.pen(ctx, this.drag.cells, C.yellow, 0.7)
    const lit = new Set(this.drag?.cells ?? [])
    this.grid.forEach((ch, i) => {
      const p = this.center(i), word = this.words.find(w => this.found.has(w.word) && w.cells.includes(i))
      const pop = word && t - this.found.get(word.word).t < 0.3 ? 1 + 0.35 * (1 - (t - this.found.get(word.word).t) / 0.3) : 1
      label(ctx, ch, p.x, p.y + 1, s * 0.56, { fill: lit.has(i) ? '#2F6FE0' : C.ink, outline: null, scale: lit.has(i) ? 1.15 : pop })
    })
    // The words to find, two columns under the grid.
    label(ctx, this.theme.toUpperCase(), this.w / 2, this.listY - 2, 15, { fill: C.yellow })
    this.words.forEach((w, k) => {
      const col = k % 2, row = Math.floor(k / 2), x = this.w / 2 + (col ? 1 : -1) * this.field.w * 0.24, y = this.listY + 24 + row * 24
      const got = this.found.get(w.word)
      box(ctx, x - 70, y - 11, 140, 22, got ? got.pen : 'rgba(255,255,255,0.88)', { stroke: C.ink, line: 2, r: 11 })
      label(ctx, w.word, x, y + 1, 14, { fill: C.ink, outline: null, alpha: got ? 0.75 : 1 })
      if (got) box(ctx, x - 40, y - 1, 80, 2.5, C.ink, { r: 1 })
    })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['FOUND', `${this.found.size}/${COUNT}`] })
  }
}
