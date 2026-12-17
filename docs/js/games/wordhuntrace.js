// Word Hunt Race: both players get the same grid from Word Hunt (games/words.js), eight words hidden across, down or
// slanting. Drag from a word's first letter to its last; first to find all eight wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label, seg } from '../draw.js'
import { THEMES, hide } from './words.js'

const COLS = 10, ROWS = 8

/** The grid of Word Hunt lies on its side here, ten across and eight down, so that the letters are bigger in half a screen. */
export function aside({ grid, words }) {
  const turn = i => (i % ROWS) * COLS + Math.floor(i / ROWS), out = []
  grid.forEach((ch, i) => (out[turn(i)] = ch))
  return { grid: out, words: words.map(w => ({ ...w, cells: w.cells.map(turn) })) }
}

export class WordHuntRace extends Scene {
  get hint() { return 'Drag from the first letter of a word to its last · across, down or slanting · first to find all eight' }

  build() {
    const themes = Object.keys(THEMES)
    this.theme = themes[Math.floor(Math.random() * themes.length)]
    this.puz = aside(hide(this.theme))
    this.p = PLAYERS.map(() => ({ found: [], drag: null }))
    this.k = Math.min((this.W - 28) / COLS, (this.H - 84) / ROWS)
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  cell(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * this.k, y: 70 + (ROWS - 1 - Math.floor(i / COLS) + 0.5) * this.k } }

  at(x, y, pl) {
    const l = this.lp(x, y, pl)
    let best = null, d = this.k * 0.6
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = this.cell(i), e = Math.hypot(c.x - l.x, c.y - l.y)
      if (e < d) (d = e), (best = i)
    }
    return best
  }

  touchDown(id, x, y, pl) {
    const i = this.at(x, y, pl)
    if (!this.live || this.over || i === null) return
    this.p[pl].drag = { id, from: i, to: i }
  }

  touchMove(id, x, y, pl) {
    const d = this.p[pl].drag, i = this.at(x, y, pl)
    if (d?.id === id && i !== null) d.to = i
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], d = me.drag
    if (d?.id !== id) return
    me.drag = null
    const w = this.puz.words.find(w => !me.found.includes(w.word) && ((w.cells[0] === d.from && w.cells.at(-1) === d.to) || (w.cells[0] === d.to && w.cells.at(-1) === d.from)))
    if (!w) return d.from !== d.to && sfx('thud')
    me.found.push(w.word)
    sfx('pop')
    buzz(10)
    if (me.found.length === this.puz.words.length && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    const k = this.k
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const c0 = this.sp(this.W / 2, 70 + (ROWS * k) / 2, pl)
      box(ctx, c0.x - (COLS * k) / 2 - 4, c0.y - (ROWS * k) / 2 - 4, COLS * k + 8, ROWS * k + 8, '#FFFDF7', { stroke: C.ink, line: 3, r: 10 })
      for (const w of this.puz.words) if (me.found.includes(w.word)) {
        const p = this.cell(w.cells[0]), q = this.cell(w.cells.at(-1)), a1 = this.sp(p.x, p.y, pl), b1 = this.sp(q.x, q.y, pl)
        seg(ctx, a1.x, a1.y, b1.x, b1.y, 'rgba(155,211,126,0.8)', k * 0.7)
      }
      if (me.drag) {
        const p = this.cell(me.drag.from), q = this.cell(me.drag.to), a1 = this.sp(p.x, p.y, pl), b1 = this.sp(q.x, q.y, pl)
        seg(ctx, a1.x, a1.y, b1.x, b1.y, 'rgba(255,201,61,0.7)', k * 0.7)
      }
      this.puz.grid.forEach((ch, i) => {
        const c = this.cell(i), p = this.sp(c.x, c.y, pl)
        label(ctx, ch, p.x, p.y, k * 0.55, { angle: a, fill: C.ink, outline: null })
      })
      // Words still to find, in two short lines at the player's edge.
      const left = this.puz.words.map(w => w.word).filter(w => !me.found.includes(w))
      const t = this.sp(this.W / 2, 50, pl)
      label(ctx, `${this.theme} · ${me.found.length} of 8 · them ${this.p[1 - pl].found.length}`, t.x, t.y, 15, { angle: a })
      const list = this.sp(this.W / 2, 22, pl)
      box(ctx, list.x - 130, list.y - 18, 260, 36, 'rgba(36,33,59,0.62)', { r: 14 })
      for (const line of [0, 1]) {
        const q = this.sp(this.W / 2, 30 - line * 16, pl)
        label(ctx, left.slice(line * 4, line * 4 + 4).join('  '), q.x, q.y, 13, { angle: a })
      }
    }
  }
}
