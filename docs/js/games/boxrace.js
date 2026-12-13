// Fence It Off: the puzzle of Box Split (games/boxsplit.js) for two, on its side. Cut the field into boxes, each with one number
// in it that says how many squares it has. The same field for both; first to fence it all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { COLS, ROWS, fits, makeSplit, solved } from './boxsplit.js'

const SIDE = 45, MID = 214, TINTS = ['#FFB3C7', '#FFD98A', '#9FD3F5', '#C9B3F5', '#FFC59E', '#9EE6D8', '#F5B3E6']

export class BoxRace extends Scene {
  get hint() { return 'Drag corner to corner to fence a box: one number in it, and as many squares as it says · tap a box to remove it' }

  build() {
    this.clues = makeSplit().clues
    this.p = PLAYERS.map(() => ({ boxes: [], drag: null }))
  }

  /** The grid's columns run up the field, so that it fits. */
  at(c, r) { return { x: this.W / 2 + (r - ROWS / 2) * SIDE, y: MID + (c - COLS / 2) * SIDE } }
  cell(x, y, pl) {
    const l = this.lp(x, y, pl), r = Math.floor((l.x - this.at(0, 0).x) / SIDE), c = Math.floor((l.y - this.at(0, 0).y) / SIDE)
    return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : { c, r }
  }
  rect(a, b) { return { c: Math.min(a.c, b.c), r: Math.min(a.r, b.r), w: Math.abs(a.c - b.c) + 1, h: Math.abs(a.r - b.r) + 1 } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], at = this.cell(x, y, pl)
    if (!this.live || this.over || !at || me.drag) return
    me.drag = { id, from: at, to: at }
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], at = this.cell(x, y, pl)
    if (me.drag?.id === id && at) me.drag.to = at
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.drag?.id !== id) return
    const n = this.rect(me.drag.from, me.drag.to), apart = o => o.c + o.w <= n.c || n.c + n.w <= o.c || o.r + o.h <= n.r || n.r + n.h <= o.r, had = me.boxes.length
    me.drag = null
    if (this.over) return
    me.boxes = me.boxes.filter(apart)
    // A tap only takes a box away, unless the square itself says one.
    if (n.w * n.h > 1 || (had === me.boxes.length && this.clues.get(n.r * COLS + n.c) === 1)) me.boxes.push(n)
    sfx('tap')
    buzz(5)
    if (!solved(this.clues, me.boxes)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 34, pl), done = p => p.boxes.filter(o => fits(this.clues, o)).reduce((n, o) => n + o.w * o.h, 0)
      const put = (o, fill, line, stroke) => { const p = this.at(o.c, o.r), q = this.sp(p.x + (o.h * SIDE) / 2, p.y + (o.w * SIDE) / 2, pl); box(ctx, q.x - (o.h * SIDE) / 2 + 3, q.y - (o.w * SIDE) / 2 + 3, o.h * SIDE - 6, o.w * SIDE - 6, fill, { stroke, line, r: 11 }) }
      box(ctx, m.x - (ROWS * SIDE) / 2 - 6, m.y - (COLS * SIDE) / 2 - 6, ROWS * SIDE + 12, COLS * SIDE + 12, '#7A5236', { stroke: C.ink, line: 4, r: 14 })
      for (let i = 0; i < COLS * ROWS; i++) put({ c: i % COLS, r: Math.floor(i / COLS), w: 1, h: 1 }, '#CFE8A9')
      me.boxes.forEach(o => put(o, fits(this.clues, o) ? TINTS[(o.c + o.r * 3) % TINTS.length] : '#F1EEF7', 5, C.ink))
      if (me.drag) put(this.rect(me.drag.from, me.drag.to), 'rgba(255,255,255,0.55)', 5, C.yellow)
      if (this.live || this.over) for (const [i, n] of this.clues) { const q = this.at((i % COLS) + 0.5, Math.floor(i / COLS) + 0.5), p = this.sp(q.x, q.y, pl); label(ctx, `${n}`, p.x, p.y, 23, { angle: a }) }
      label(ctx, `${COLS * ROWS - done(me)} squares to go · them ${COLS * ROWS - done(this.p[1 - pl])}`, t.x, t.y, 17, { angle: a })
    }
  }
}
