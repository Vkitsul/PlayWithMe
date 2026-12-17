// Straight Line: look where the two posts stand, put your finger on yours and draw. The moment you begin everything goes dark,
// and only when you let go do you see your line. Straight, and to the right place: up to 100. Five lines, the same for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const LINES = 5, TIME = 8

/** Two posts, well apart. */
export function posts(random = Math.random) {
  for (;;) {
    const [a, b] = [0, 1].map(() => ({ x: 40 + random() * 298, y: 70 + random() * 290 })), d = Math.hypot(a.x - b.x, a.y - b.y)
    if (d > 210 && d < 330) return [a, b]
  }
}

/** Up to 100: how far the line strays from the straight way, and how far from the post it ends. */
export function grade([a, b], line) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), end = line.at(-1)
  const off = line.reduce((s, p) => s + Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / d, 0) / line.length
  return Math.max(0, Math.round(100 - off * 2.5 - Math.max(0, Math.hypot(end.x - b.x, end.y - b.y) - 4) * 0.8))
}

export class StraightLine extends Scene {
  get hint() { return 'From the post with your colour straight to the other one, in the dark · up to 100 a line · best of five lines in all' }

  build() {
    this.all = Array.from({ length: LINES }, () => posts())
    this.k = 0
    this.sum = [0, 0]
    this.round()
  }

  round() {
    this.t = 0
    this.done = false
    this.p = PLAYERS.map(() => ({ line: [], id: null, mark: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), a = this.all[this.k][0]
    if (!this.live || this.over || this.done || me.id !== null || me.mark !== null || Math.hypot(l.x - a.x, l.y - a.y) > 40) return
    Object.assign(me, { id, line: [a] })
    sfx('tick')
    buzz(5)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), e = me.line.at(-1)
    if (me.id === id && Math.hypot(l.x - e.x, l.y - e.y) > 5) me.line.push(l)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    // A slip of the finger is not a line yet.
    if (me.line.length < 8) return (me.line = [])
    this.rate(pl)
  }

  rate(pl) {
    const me = this.p[pl]
    me.id = null
    me.mark = me.line.length < 8 ? 0 : grade(this.all[this.k], me.line)
    this.sum[pl] += me.mark
    sfx(me.mark > 70 ? 'pop' : 'tap')
  }

  tick(dt) {
    this.t += dt
    if (this.done) return
    if (this.t > TIME) for (const pl of PLAYERS) if (this.p[pl].mark === null) this.rate(pl)
    if (this.p.some(me => me.mark === null)) return
    this.done = true
    this.after(1.8, () => {
      if (this.k < LINES - 1) return (this.k++, this.round())
      const [a, b] = this.sum
      this.finish(a === b ? null : a > b ? 0 : 1)
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), [f, g] = this.all[this.k].map(q => this.sp(q.x, q.y, pl)), on = this.live || this.over, t = this.sp(this.W / 2, 22, pl), m = this.sp(this.W / 2, 46, pl)
      label(ctx, `Line ${this.k + 1} of ${LINES} · you ${this.sum[pl]} · them ${this.sum[1 - pl]}`, t.x, t.y, 17, { angle: a })
      if (!on) continue
      if (me.id === null) {
        if (me.mark !== null) seg(ctx, f.x, f.y, g.x, g.y, 'rgba(255,255,255,0.8)', 4)
        for (const [w, col] of [[10, C.ink], [5, PLAYER_COLOR[pl]]]) me.line.slice(1).forEach((q, i) => { const p = this.sp(me.line[i].x, me.line[i].y, pl), r = this.sp(q.x, q.y, pl); seg(ctx, p.x, p.y, r.x, r.y, col, w) })
        // The goal is a flag in a ring, the start is the mascot looking at it.
        circle(ctx, g.x, g.y, 24 + Math.sin(this.time * 5) * 2)
        ctx.setLineDash([6, 7])
        ctx.lineWidth = 3
        ctx.strokeStyle = C.white
        ctx.stroke()
        ctx.setLineDash([])
        disc(ctx, g.x, g.y, 14, C.white, 5)
        this.facing(ctx, this.all[this.k][1].x, this.all[this.k][1].y, pl, () => {
          seg(ctx, 0, 0, 0, -34, C.ink, 5)
          box(ctx, 1, -36, 22 + Math.sin(this.time * 5) * 2, 14, C.yellow, { stroke: C.ink, line: 2.5, r: 3 })
        })
        blob(ctx, f.x, f.y, 20, PLAYER_COLOR[pl], { angle: a, look: g, mood: me.mark === null || me.mark >= 50 ? 'happy' : 'sad' })
      }
      label(ctx, me.mark !== null ? `${me.mark} points` : me.id !== null ? 'Let go at the other post' : `Start at your colour · ${Math.max(0, Math.ceil(TIME - this.t))} s`, m.x, m.y, 18, { angle: a, fill: C.yellow })
    }
  }
}
