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
    this.p = PLAYERS.map(() => ({ n: 0, id: null, tx: 0, ty: 0, lx: 0, ly: 0 }))
    for (const me of this.p) this.put(me)
  }

  put(me) { Object.assign(me, this.tables[me.n].start, { vx: 0, vy: 0, fall: null, spots: [[0, 0, 1], [0.9, 0, -0.4], [-0.5, 0.8, -0.3], [-0.4, -0.8, -0.4]] }) }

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
      const me = this.p[pl], { goal, traps } = this.tables[me.n], drag = Math.exp(-1.1 * dt), lean = Math.min(1, dt * 12)
      // The table itself leans a little behind the finger.
      me.lx += (me.tx - me.lx) * lean
      me.ly += (me.ty - me.ly) * lean
      if (me.fall) { if (this.time - me.fall.t > 0.4) this.put(me); continue }
      // The rim of a hole is rounded: too close, and the ball is drawn in.
      for (const t of [...traps, goal]) { const dx = t.x - me.x, dy = t.y - me.y; if (Math.hypot(dx, dy) < HOLE + 7) (me.vx += dx * 14 * dt), (me.vy += dy * 14 * dt) }
      me.vx = (me.vx + me.tx * PULL * dt) * drag
      me.vy = (me.vy + me.ty * PULL * dt) * drag
      me.x += me.vx * dt
      me.y += me.vy * dt
      // Its spots roll with it.
      const rx = (me.vx * dt) / BALL, ry = (me.vy * dt) / BALL
      for (const s of me.spots) { const [x, y, z] = s, n = [x + rx * z, y + ry * z, z - rx * x - ry * y], d = Math.hypot(...n); s.splice(0, 3, n[0] / d, n[1] / d, n[2] / d) }
      for (const [k, v, lo, hi] of [['x', 'vx', 16, this.W - 16], ['y', 'vy', LOW, this.H - 16]]) if (me[k] < lo || me[k] > hi) {
        me[k] = Math.max(lo, Math.min(hi, me[k]))
        if (Math.abs(me[v]) > 60) sfx('tick')
        me[v] *= -0.4
      }
      const p = this.sp(me.x, me.y, pl)
      if (Math.hypot(goal.x - me.x, goal.y - me.y) < HOLE) {
        this.spark(p.x, p.y, 0.8, C.yellow)
        sfx('cheer')
        if (me.n === TABLES - 1) return this.finish(pl)
        me.n++
        this.put(me)
      } else {
        const t = traps.find(t => Math.hypot(t.x - me.x, t.y - me.y) < HOLE)
        if (!t) continue
        this.puff(p.x, p.y, C.cream, 10, 6)
        sfx('thud')
        buzz(25)
        me.fall = { ...t, t: this.time }
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { goal, traps } = this.tables[me.n], lo = this.sp(0, LOW - 18, pl), hi = this.sp(this.W, this.H - 4, pl)
      const bx = Math.min(lo.x, hi.x) + 4, by = Math.min(lo.y, hi.y), bw = this.W - 8, bh = this.H - LOW + 14, dl = this.sp(me.lx, me.ly, pl), d0 = this.sp(0, 0, pl), ux = dl.x - d0.x, uy = dl.y - d0.y
      box(ctx, bx, by, bw, bh, '#E2B77C', { stroke: C.ink, line: 5, r: 18 })
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(bx + 3, by + 3, bw - 6, bh - 6, 15)
      ctx.clip()
      for (let k = 0; k < 7; k++) { const x = bx + (k + 0.5) * (bw / 7); seg(ctx, x + bw / 14, by, x + bw / 14, by + bh, 'rgba(120,70,30,0.3)', 2.5); for (const s of [0.2, 0.55, 0.8]) seg(ctx, x - 8 + (k % 3) * 6, by + bh * s, x - 8 + (k % 3) * 6, by + bh * s + 34, 'rgba(120,70,30,0.16)', 3) }
      // The side that dips lies in shade, the other catches the light.
      const g0 = ctx.createLinearGradient(bx + bw / 2 - ux * 190, by + bh / 2 - uy * 190, bx + bw / 2 + ux * 190 + 0.01, by + bh / 2 + uy * 190), deep = Math.hypot(ux, uy)
      g0.addColorStop(0, `rgba(255,250,225,${deep * 0.45})`)
      g0.addColorStop(0.5, 'rgba(255,250,225,0)')
      g0.addColorStop(1, `rgba(60,30,50,${deep * 0.42})`)
      ctx.fillStyle = g0
      ctx.fillRect(bx, by, bw, bh)
      ctx.restore()
      for (const t of traps) { const p = this.sp(t.x, t.y, pl); disc(ctx, p.x, p.y, HOLE, '#6B4A3A', 4, false); disc(ctx, p.x + ux * 4, p.y + uy * 4 + 1, HOLE - 4, '#2A1C38', 0, false) }
      const g = this.sp(goal.x, goal.y, pl), f = this.sp(goal.x, goal.y + 34, pl), e = this.sp(goal.x + 17, goal.y + 26, pl), m = this.sp(goal.x, goal.y + 18, pl)
      disc(ctx, g.x, g.y, HOLE, '#7BD88F', 4, false)
      seg(ctx, g.x, g.y, f.x, f.y, C.ink, 4)
      ctx.beginPath()
      for (const q of [f, e, m]) ctx.lineTo(q.x, q.y)
      ctx.fillStyle = C.red
      ctx.fill()
      ctx.lineWidth = 3
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const p = this.sp(me.x, me.y, pl), v = this.sp(me.x + me.tx * 34, me.y + me.ty * 34, pl)
      if (me.id !== null) seg(ctx, p.x, p.y, v.x, v.y, 'rgba(36,33,59,0.4)', 5)
      const u = me.fall ? Math.min(1, (this.time - me.fall.t) / 0.35) : 0, at = me.fall ? this.sp(me.x + (me.fall.x - me.x) * u, me.y + (me.fall.y - me.y) * u, pl) : p, k = 1 - u * 0.75
      if (!me.fall) disc(ctx, p.x + 3 + ux * 7, p.y + 5 + uy * 7, BALL, 'rgba(60,30,50,0.3)', 0, false)
      ctx.globalAlpha = 1 - u * 0.8
      disc(ctx, at.x, at.y, BALL * k, PLAYER_COLOR[pl], 4, false)
      if (!me.fall) for (const [x, y, z] of me.spots) if (z > 0.15) { const s = this.sp(me.x + x * BALL * 0.72, me.y + y * BALL * 0.72, pl); disc(ctx, s.x, s.y, 3.4 * z, 'rgba(255,255,255,0.85)', 0, false) }
      ctx.globalAlpha = 1
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Table ${me.n + 1} of ${TABLES} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
