// Croquet: flick your ball through the two hoops in order, then hit the peg. Each player plays their own lawn at the
// same time; a stroke can only start once your ball has stopped. First to hit the peg wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const R = 10, GAP = 24, POST = 4
const FRICTION = 1.6, STOP = 12

/** Hoops then the peg, as shares of the lawn (x of W, y of H). */
export const COURSE = [{ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.62 }, { x: 0.5, y: 0.85, peg: true }]

/** Whether a ball moving from y0 to y1 at x goes through a hoop at (hx, hy), heading away from the player. */
export const through = (x, y0, y1, hx, hy) => y0 < hy && y1 >= hy && Math.abs(x - hx) < GAP - R

export class Croquet extends Scene {
  get hint() { return 'Flick your ball through hoop 1, then hoop 2, then hit the peg · wait for it to stop' }

  build() {
    this.b = PLAYERS.map(() => ({ x: this.W / 2, y: 50, vx: 0, vy: 0, next: 0, strokes: 0 }))
    this.swipe = new Map()
  }

  at(k) { return { x: COURSE[k].x * this.W, y: COURSE[k].y * this.H } }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    // A mown lawn in stripes.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => { for (let k = 0; k < 8; k++) box(ctx, -this.W / 2 + 14 + (k * (this.W - 28)) / 8, -this.H + 8, (this.W - 28) / 8, this.H - 44, k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(40,120,50,0.12)') })
    for (const pl of PLAYERS) COURSE.forEach((c, k) => {
      const h = this.at(k), a = this.angle(pl)
      if (c.peg) {
        const p = this.sp(h.x, h.y, pl)
        disc(ctx, p.x, p.y, 9, C.yellow, 3)
        this.facing(ctx, h.x, h.y, pl, () => { for (const [y, col] of [[0, C.white], [-8, C.red], [-16, C.yellow], [-24, '#3E8BFF']]) box(ctx, -6, y - 8, 12, 9, col, { stroke: C.ink, line: 2.5, r: 2 }); disc(ctx, 0, -35, 6.5, C.yellow, 2.5, false) })
        return
      }
      const l = this.sp(h.x - GAP, h.y, pl), r = this.sp(h.x + GAP, h.y, pl), t = this.sp(h.x, h.y - 22, pl)
      seg(ctx, l.x, l.y, r.x, r.y, 'rgba(255,255,255,0.35)', 2)
      this.facing(ctx, h.x, h.y, pl, () => {
        // A hoop standing up, with its shadow on the grass.
        for (const [dx, dy, w, col] of [[7, 5, 6, 'rgba(36,33,59,0.2)'], [0, 0, 11, C.ink], [0, 0, 6, k ? '#FF9EB8' : '#FFFDF7']]) {
          ctx.beginPath()
          ctx.moveTo(-GAP + dx, dy)
          ctx.lineTo(-GAP + dx, -20 + dy)
          ctx.quadraticCurveTo(-GAP + dx, -34 + dy, dx, -34 + dy)
          ctx.quadraticCurveTo(GAP + dx, -34 + dy, GAP + dx, -20 + dy)
          ctx.lineTo(GAP + dx, dy)
          ctx.lineWidth = w
          ctx.lineCap = 'round'
          ctx.strokeStyle = col
          ctx.stroke()
        }
      })
      for (const q of [l, r]) disc(ctx, q.x, q.y, POST, '#FFFDF7', 2)
      label(ctx, String(k + 1), t.x, t.y, 14, { angle: a, alpha: 0.8 })
    })
  }

  moving(me) { return Math.hypot(me.vx, me.vy) > 0 }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    const me = s && this.b[s.pl]
    if (!s || !this.live || this.over || this.moving(me)) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, sp = Math.hypot(vx, vy)
    if (sp < 60) return
    const k = Math.min(1, 900 / sp)
    me.vx = vx * k
    me.vy = vy * k
    me.strokes++
    sfx('hit')
    buzz(8)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.b[pl]
      if (!this.moving(me)) continue
      const y0 = me.y
      me.x += me.vx * dt
      me.y += me.vy * dt
      if (me.x < R || me.x > this.W - R) (me.vx = -me.vx), (me.x = Math.max(R, Math.min(this.W - R, me.x)))
      if (me.y < R || me.y > this.H - R) (me.vy = -me.vy), (me.y = Math.max(R, Math.min(this.H - R, me.y)))
      // Hoop posts knock the ball back.
      for (const [k, c] of COURSE.entries()) if (!c.peg) for (const side of [-1, 1]) {
        const h = this.at(k), px = h.x + side * GAP, d = Math.hypot(me.x - px, me.y - h.y)
        if (d < R + POST) {
          const nx = (me.x - px) / d, ny = (me.y - h.y) / d, dot = me.vx * nx + me.vy * ny
          if (dot < 0) (me.vx -= 2 * dot * nx), (me.vy -= 2 * dot * ny)
        }
      }
      const goal = COURSE[me.next], h = this.at(me.next)
      if (goal.peg ? Math.hypot(me.x - h.x, me.y - h.y) < R + 9 : through(me.x, y0, me.y, h.x, h.y)) {
        me.next++
        sfx(goal.peg ? 'cheer' : 'pop')
        buzz(12)
        if (goal.peg && !this.over) return this.finish(pl)
        this.pop(`Hoop ${me.next}!`, { players: [pl], size: 24, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: 120 } })
      }
      const f = Math.exp(-FRICTION * dt)
      me.vx *= f
      me.vy *= f
      if (Math.hypot(me.vx, me.vy) < STOP) me.vx = me.vy = 0
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.b[pl], p = this.sp(me.x, me.y, pl), a = this.angle(pl), h = this.at(Math.min(me.next, COURSE.length - 1)), q = this.sp(h.x, h.y, pl)
      disc(ctx, q.x, q.y, 18 + Math.sin(this.time * 5) * 2, 'rgba(255,214,74,0.25)', 0)
      disc(ctx, p.x, p.y, R, PLAYER_COLOR[pl], 3)
      ctx.beginPath()
      ctx.arc(p.x, p.y, R * 0.6, (me.x + me.y) * 0.08, (me.x + me.y) * 0.08 + 2)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.white
      ctx.stroke()
      // The player with the mallet, beside a ball that lies still.
      if (Math.hypot(me.vx, me.vy) < STOP && !this.over) this.facing(ctx, me.x, me.y, pl, () => {
        const side = me.x < 60 ? 1 : -1
        runner(ctx, side * 34, 12, 15, PLAYER_COLOR[pl], { stride: 0.5, look: { x: side * 34 + h.x - me.x, y: 12 - h.y + me.y } })
        for (const [w, col] of [[7, C.ink], [3.5, '#D99A5B']]) seg(ctx, side * 20, 8, side * 8, 20, col, w)
        box(ctx, side * 6 - 11, 17, 22, 11, '#C97F38', { stroke: C.ink, line: 2.5, r: 3 })
      })
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `Strokes ${me.strokes}`, s.x, s.y, 15, { angle: a, alpha: 0.85 })
    }
  }
}
