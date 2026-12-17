// Draw It Again: a line is drawn before your eyes and then it is gone. Draw it from memory, in one go. Up to ten points the closer
// you are. Six lines, the same for both; most points win.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const ROUNDS = 6
const SHOW = 2.4, DRAW = 6, TELL = 2.2, AREA = { x: 34, y: 78, w: 310, h: 300 }

/** A soft line through the points: forty-eight dots, evenly apart. */
export function even(way, many = 48) {
  const run = [0]
  for (let i = 1; i < way.length; i++) run.push(run[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y))
  const out = []
  for (let k = 0, j = 0; k < many; k++) {
    const s = (run.at(-1) * k) / (many - 1)
    while (j < way.length - 2 && run[j + 1] < s) j++
    const f = (s - run[j]) / (run[j + 1] - run[j] || 1), a = way[j], b = way[j + 1] ?? a
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f })
  }
  return out
}

/** A random line with `bends` corners, rounded (Catmull-Rom). */
export function squiggle(bends, area, random = Math.random) {
  const pts = []
  while (pts.length < bends + 2) {
    const p = { x: area.x + random() * area.w, y: area.y + random() * area.h }, last = pts.at(-1)
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > Math.min(area.w, area.h) * 0.45) pts.push(p)
  }
  const way = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    const at = (k, t) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
    for (let t = 0; t < 1; t += 0.1) way.push({ x: at('x', t), y: at('y', t) })
  }
  return [...way, pts.at(-1)]
}

/** Points for a drawing: how far its dots lie from those of the line, whichever end it was begun at. */
export function points(line, mine) {
  if (mine.length < 2) return 0
  const a = even(line), b = even(mine), off = c => a.reduce((s, p, i) => s + Math.hypot(p.x - c[i].x, p.y - c[i].y), 0) / a.length
  return Math.max(0, Math.min(10, 10 - Math.round((Math.min(off(b), off([...b].reverse())) - 7) / 5)))
}

export class DrawAgain extends Scene {
  get hint() { return 'Watch the line, then draw it from memory in one go · six lines, most points win' }

  build() {
    this.all = Array.from({ length: ROUNDS }, (_, k) => even(squiggle(1 + Math.floor(k / 2), { x: AREA.x + 35, y: AREA.y + 35, w: AREA.w - 70, h: AREA.h - 70 })))
    this.sum = [0, 0]
    this.k = -1
    this.next()
  }

  next() {
    this.k++
    this.t = 0
    this.p = PLAYERS.map(() => ({ id: null, way: [], done: false }))
  }

  get phase() { return this.t < SHOW ? 'show' : this.t < SHOW + DRAW ? 'draw' : 'tell' }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && this.phase === 'draw' && me.id === null && !me.done) Object.assign(me, { id, way: [this.lp(x, y, pl)] })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), e = me.way.at(-1)
    if (me.id === id && this.phase === 'draw' && Math.hypot(l.x - e.x, l.y - e.y) > 3) me.way.push(l)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    // A slip of the finger does not count.
    if (me.way.length < 5) return (me.way = [])
    me.done = true
    if (this.phase === 'draw' && this.p.every(q => q.done)) this.judge()
  }

  judge() {
    this.t = SHOW + DRAW
    sfx('pop')
    for (const pl of PLAYERS) {
      const n = points(this.all[this.k], this.p[pl].way)
      this.sum[pl] += n
      this.p[pl].id = null
      this.pop(`+${n}`, { players: [pl], size: 40, color: n > 6 ? C.yellow : C.white, hold: 0.6 })
    }
  }

  tick(dt) {
    const was = this.phase
    this.t += dt
    if (was === 'draw' && this.phase === 'tell') this.judge()
    if (this.t < SHOW + DRAW + TELL) return
    if (this.k + 1 < ROUNDS) return this.next()
    const [a, b] = this.sum
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  line(ctx, pl, way, col, w) {
    ctx.beginPath()
    way.forEach((q, i) => { const p = this.sp(q.x, q.y, pl); ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y) })
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = w
    ctx.strokeStyle = col
    ctx.stroke()
  }

  draw(ctx) {
    const on = this.live || this.over, line = this.all[this.k]
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(AREA.x + AREA.w / 2, AREA.y + AREA.h / 2, pl), t = this.sp(this.W / 2, 54, pl), s = this.sp(this.W / 2, 24, pl)
      box(ctx, m.x - AREA.w / 2, m.y - AREA.h / 2, AREA.w, AREA.h, '#FFFDF4', { stroke: C.ink, line: 5, r: 18 })
      if (on && this.phase !== 'draw') {
        const seen = this.phase === 'show' ? line.slice(0, 2 + Math.floor((this.t / 0.9) * 46)) : line
        this.line(ctx, pl, seen, this.phase === 'tell' ? '#FFC93D' : C.ink, 8)
        const b = this.sp(line[0].x, line[0].y, pl)
        disc(ctx, b.x, b.y, 8, '#7BC043', 3, false)
      }
      if (me.way.length > 1) this.line(ctx, pl, me.way, PLAYER_COLOR[pl], 5)
      label(ctx, !on ? '' : this.phase === 'show' ? 'Look…' : this.phase === 'draw' ? `Draw it! ${Math.ceil(SHOW + DRAW - this.t)}` : 'This is how it was', t.x, t.y, 22, { angle: a, fill: C.yellow })
      label(ctx, `Line ${this.k + 1} of ${ROUNDS} · you ${this.sum[pl]} · them ${this.sum[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}
