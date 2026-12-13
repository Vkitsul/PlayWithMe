// Domino Hunt: a box of dominoes, seen from above without the lines between them. Find where each one lies: every pair of numbers is
// there exactly once. Slide from one half to the other to mark a domino, tap it to take the mark away. A small box, then a big one;
// the same for both. First to find them all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

/** Highest number, columns and rows of each box. */
export const BOXES = [[3, 5, 4], [4, 6, 5]]
const MID = 226, PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]]]

const name = (g, a, b) => [g[a], g[b]].sort().join('')

/** The numbers, and one way the dominoes may lie: pairs of squares. */
export function makeBox([top, w, h], random = Math.random) {
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
  for (;;) {
    const used = Array(w * h).fill(false), lie = []
    // Fill square by square, each to the right or down; a dead end starts again.
    for (let i = 0; i < w * h; i++) {
      if (used[i]) continue
      const to = mix([(i + 1) % w ? i + 1 : -1, i + w < w * h ? i + w : -1]).find(j => j > 0 && !used[j])
      if (to === undefined) break
      used[i] = used[to] = true
      lie.push([i, to])
    }
    if (lie.length * 2 < w * h) continue
    const set = []
    for (let a = 0; a <= top; a++) for (let b = a; b <= top; b++) set.push(random() < 0.5 ? [a, b] : [b, a])
    const grid = Array(w * h)
    mix(set).forEach(([a, b], k) => { grid[lie[k][0]] = a; grid[lie[k][1]] = b })
    return { grid, lie, w, h }
  }
}

/** Marks that name the same domino as another one. */
export const twice = (grid, marks) => marks.filter(([a, b]) => marks.filter(([c, d]) => name(grid, a, b) === name(grid, c, d)).length > 1)
export const solved = (grid, marks) => marks.length * 2 === grid.length && !twice(grid, marks).length

export class DominoHunt extends Scene {
  get hint() { return 'Slide over two squares to mark a domino, tap to undo · every domino is there just once · first through both boxes' }

  build() {
    this.all = BOXES.map(b => makeBox(b))
    this.p = PLAYERS.map(() => ({ k: 0, marks: [], id: null, from: null }))
  }

  side(w) { return w > 5 ? 52 : 58 }
  at(i, { w, h }) { const s = this.side(w); return { x: this.W / 2 + ((i % w) - (w - 1) / 2) * s, y: MID + ((h - 1) / 2 - Math.floor(i / w)) * s } }
  cell(l, q) { const s = this.side(q.w) / 2; return q.grid.findIndex((_, k) => Math.max(Math.abs(this.at(k, q).x - l.x), Math.abs(this.at(k, q).y - l.y)) < s) }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.live && !this.over && me.id === null && me.k < BOXES.length ? this.cell(this.lp(x, y, pl), this.all[me.k]) : -1
    if (i >= 0) Object.assign(me, { id, from: i })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], q = this.all[me.k]
    if (me.id !== id || me.from === null || this.over) return
    const i = this.cell(this.lp(x, y, pl), q), a = me.from
    if (i < 0 || i === a) return
    if (Math.abs((i % q.w) - (a % q.w)) + Math.abs(Math.floor(i / q.w) - Math.floor(a / q.w)) !== 1) return
    me.from = null
    me.marks = [...me.marks.filter(m => !m.includes(i) && !m.includes(a)), [Math.min(a, i), Math.max(a, i)]]
    sfx('tap')
    buzz(6)
    if (!solved(q.grid, me.marks)) return
    sfx('cheer')
    if (me.k + 1 === BOXES.length) return this.finish(pl)
    this.pop('Box done!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    me.id = null
    me.k++
    me.marks = []
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (me.from === null || this.over) return
    const n = me.marks.length
    me.marks = me.marks.filter(m => !m.includes(me.from))
    if (me.marks.length < n) sfx('tick')
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], q = this.all[me.k], s = this.side(q.w), a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 34, pl), bad = new Set(twice(q.grid, me.marks).flat())
      box(ctx, m.x - (q.w * s) / 2 - 8, m.y - (q.h * s) / 2 - 8, q.w * s + 16, q.h * s + 16, '#7A5236', { stroke: C.ink, line: 5, r: 14 })
      for (const [u, v] of me.marks) {
        const g = this.at(u, q), h = this.at(v, q), p = this.sp((g.x + h.x) / 2, (g.y + h.y) / 2, pl), w = s + Math.abs(g.x - h.x), hh = s + Math.abs(g.y - h.y)
        box(ctx, p.x - w / 2 + 2, p.y - hh / 2 + 2, w - 4, hh - 4, bad.has(u) ? '#FFB3A7' : '#FFFDF4', { stroke: C.ink, line: 3.5, r: 11 })
      }
      const marked = new Set(me.marks.flat())
      q.grid.forEach((v, i) => {
        const g = this.at(i, q), p = this.sp(g.x, g.y, pl)
        if (!marked.has(i)) box(ctx, p.x - s / 2 + 2, p.y - s / 2 + 2, s - 4, s - 4, me.id !== null && me.from === i ? C.yellow : '#D9BE93', { r: 7 })
        if (!this.live && !this.over) return
        if (!v) label(ctx, '0', p.x, p.y, 20, { angle: a, fill: '#9A7B55', outline: null })
        for (const [dx, dy] of PIPS[v]) disc(ctx, p.x + dx * 11, p.y + dy * 11, 5.5, C.ink, 0, false)
      })
      label(ctx, `Box ${me.k + 1} of ${BOXES.length} · ${q.grid.length / 2 - me.marks.length} to find · them ${this.p[1 - pl].k ? `in box ${this.p[1 - pl].k + 1}` : `${this.all[0].grid.length / 2 - this.p[1 - pl].marks.length}`}`, t.x, t.y, 16, { angle: a })
    }
  }
}
