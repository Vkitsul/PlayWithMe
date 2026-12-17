// Tilt Table: put a finger down and drag to tilt the table; the ball rolls that way, faster the further you drag. Past the
// dark holes and into the flag's. Fall in and you start that table again. The same tables for both. First through five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const TABLES = 5, HOLE = 19, BALL = 11, PULL = 560, REACH = 70
const LOW = 62

/** Start low, goal high; one trap right in between and 3 to 7 more, with room to roll past every one. */
export function table(n, W, H, random = Math.random) {
  for (;;) {
    const start = { x: 40 + random() * (W - 80), y: LOW + 30 }, goal = { x: 40 + random() * (W - 80), y: H - 42 }
    const traps = [{ x: (start.x + goal.x) / 2, y: (start.y + goal.y) / 2 }]
    for (let k = 0; k < 400 && traps.length < n + 3; k++) {
      const t = { x: 30 + random() * (W - 60), y: LOW + 30 + random() * (H - LOW - 60) }
      if ([start, goal, ...traps].every(o => Math.hypot(o.x - t.x, o.y - t.y) > 2 * HOLE + 2 * BALL + 14)) traps.push(t)
    }
    if (traps.length === n + 3) return { start, goal, traps }
  }
}

export class TiltTable extends Scene {
  get hint() { return 'Drag to tilt the table · roll past the holes to the flag · first through five tables' }

  build() {
    this.tables = Array.from({ length: TABLES }, (_, n) => table(n, this.W, this.H))
    this.p = PLAYERS.map(() => ({ n: 0, id: null, tx: 0, ty: 0 }))
    for (const me of this.p) this.put(me)
  }

  put(me) { Object.assign(me, this.tables[me.n].start, { vx: 0, vy: 0 }) }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === null) Object.assign(me, { id, from: this.lp(x, y, pl), tx: 0, ty: 0 })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const l = this.lp(x, y, pl), dx = l.x - me.from.x, dy = l.y - me.from.y, k = 1 / Math.max(REACH, Math.hypot(dx, dy))
    Object.assign(me, { tx: dx * k, ty: dy * k })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, { id: null, tx: 0, ty: 0 })
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], { goal, traps } = this.tables[me.n], drag = Math.exp(-1.1 * dt)
      me.vx = (me.vx + me.tx * PULL * dt) * drag
      me.vy = (me.vy + me.ty * PULL * dt) * drag
      me.x += me.vx * dt
      me.y += me.vy * dt
      for (const [k, v, lo, hi] of [['x', 'vx', 16, this.W - 16], ['y', 'vy', LOW, this.H - 16]]) if (me[k] < lo || me[k] > hi) {
        me[k] = Math.max(lo, Math.min(hi, me[k]))
        me[v] *= -0.4
      }
      const p = this.sp(me.x, me.y, pl)
      if (Math.hypot(goal.x - me.x, goal.y - me.y) < HOLE) {
        this.spark(p.x, p.y, 0.8, C.yellow)
        sfx('cheer')
        if (me.n === TABLES - 1) return this.finish(pl)
        me.n++
        this.put(me)
      } else if (traps.some(t => Math.hypot(t.x - me.x, t.y - me.y) < HOLE)) {
        this.puff(p.x, p.y, C.cream, 10, 6)
        sfx('thud')
        buzz(25)
        this.put(me)
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { goal, traps } = this.tables[me.n], lo = this.sp(0, LOW - 18, pl), hi = this.sp(this.W, this.H - 4, pl)
      box(ctx, Math.min(lo.x, hi.x) + 4, Math.min(lo.y, hi.y), this.W - 8, this.H - LOW + 14, '#E2B77C', { stroke: C.ink, line: 5, r: 18 })
      for (const t of traps) { const p = this.sp(t.x, t.y, pl); disc(ctx, p.x, p.y, HOLE, '#3B2A4A', 4, false) }
      const g = this.sp(goal.x, goal.y, pl), f = this.sp(goal.x, goal.y + 34, pl), e = this.sp(goal.x + 17, goal.y + 26, pl), m = this.sp(goal.x, goal.y + 18, pl)
      disc(ctx, g.x, g.y, HOLE, '#7BD88F', 4, false)
      seg(ctx, g.x, g.y, f.x, f.y, C.ink, 4)
      ctx.beginPath()
      for (const q of [f, e, m]) ctx.lineTo(q.x, q.y)
      ctx.fillStyle = C.red
      ctx.fill()
      const p = this.sp(me.x, me.y, pl), v = this.sp(me.x + me.tx * 34, me.y + me.ty * 34, pl)
      if (me.id !== null) seg(ctx, p.x, p.y, v.x, v.y, 'rgba(36,33,59,0.4)', 5)
      disc(ctx, p.x, p.y, BALL, PLAYER_COLOR[pl], 4)
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Table ${me.n + 1} of ${TABLES} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
