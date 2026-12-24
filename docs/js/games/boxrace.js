// Fence It Off: the puzzle of Box Split (games/boxsplit.js) for two, on its side. Cut the field into boxes, each with one number
// in it that says how many squares it has. The same field for both; first to fence it all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'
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
    const n = { ...this.rect(me.drag.from, me.drag.to), t: this.time }, apart = o => o.c + o.w <= n.c || n.c + n.w <= o.c || o.r + o.h <= n.r || n.r + n.h <= o.r, had = me.boxes.length
    me.drag = null
    if (this.over) return
    me.boxes = me.boxes.filter(apart)
    // A tap only takes a box away, unless the square itself says one.
    if (n.w * n.h > 1 || (had === me.boxes.length && this.clues.get(n.r * COLS + n.c) === 1)) me.boxes.push(n)
    sfx(me.boxes.includes(n) && fits(this.clues, n) ? 'pop' : 'tap')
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
      for (let i = 0; i < COLS * ROWS; i++) { const c = i % COLS, r = Math.floor(i / COLS), g = this.at(c + 0.5, r + 0.5), p = this.sp(g.x, g.y, pl); put({ c, r, w: 1, h: 1 }, (c + r) % 2 ? '#C4E29B' : '#D3EBB0'); for (const e of [-5, 0, 5]) seg(ctx, p.x + e - 8, p.y + 15, p.x + e * 1.4 - 8, p.y + 9 - (e ? 0 : 2), 'rgba(70,130,50,0.35)', 2) }
      // A plot of the right size is a bed in flower; any other is bare earth waiting.
      for (const o of me.boxes) {
        const ok = fits(this.clues, o), tint = TINTS[(o.c + o.r * 3) % TINTS.length], age = this.time - o.t, g = this.at(o.c + o.w / 2, o.r + o.h / 2), p = this.sp(g.x, g.y, pl), k = 1 + Math.sin(age * 20) * Math.exp(-age * 9) * 0.12
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(k, k)
        ctx.translate(-p.x, -p.y)
        put(o, ok ? '#7FC36A' : '#C9A27C', 5, C.ink)
        if (ok) for (let c = o.c; c < o.c + o.w; c++) for (let r = o.r; r < o.r + o.h; r++) {
          if (this.clues.has(r * COLS + c)) continue
          const q = this.at(c + 0.5, r + 0.5), z = this.sp(q.x, q.y, pl), grow = Math.max(0, Math.min(1, age * 4 - 0.4))
          for (let n = 0; n < 5; n++) { const t = (n / 5) * Math.PI * 2 + c + r; disc(ctx, z.x + Math.cos(t) * 7 * grow, z.y + Math.sin(t) * 7 * grow, 5.5 * grow + 0.1, tint, 2, false) }
          disc(ctx, z.x, z.y, 4.5 * grow + 0.1, C.yellow, 2, false)
        }
        ctx.restore()
      }
      if (me.drag) put(this.rect(me.drag.from, me.drag.to), 'rgba(255,255,255,0.55)', 5, C.yellow)
      if (this.live || this.over) for (const [i, n] of this.clues) { const q = this.at((i % COLS) + 0.5, Math.floor(i / COLS) + 0.5), p = this.sp(q.x, q.y, pl); box(ctx, p.x - 14, p.y - 13, 28, 26, '#F3DDB3', { stroke: C.ink, line: 3, r: 7 }); label(ctx, `${n}`, p.x, p.y, 19, { angle: a, fill: C.ink, outline: null }) }
      label(ctx, `${COLS * ROWS - done(me)} squares to go · them ${COLS * ROWS - done(this.p[1 - pl])}`, t.x, t.y, 17, { angle: a })
    }
  }
}
