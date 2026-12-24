// Magnet Ball: a steel ball lies between you. Hold anywhere in your half to switch your magnet on there: it pulls the
// ball, harder the nearer it is. Pull the ball into your own hole to score. The battery drains while you hold and
// fills when you let go. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, PULL = 37000, SOFT = 90, DRAG = 0.9, MAX = 600, DRAIN = 0.42, FILL = 0.3, BALL = 17, POST = 17, HOLE_Y = 75, HOLE = 34

/** How hard a magnet at distance d pulls (px/s²): more the nearer it is, but never without limit. */
export const pull = d => (PULL * d) / (d * d + SOFT * SOFT)

export class MagnetBall extends Scene {
  get hint() { return 'Hold in your half to switch your magnet on · pull the ball into your own hole · first to five' }

  build() {
    this.p = PLAYERS.map(() => ({ score: 0, id: null, at: null, power: 1 }))
    this.serve()
  }

  /** Two rubber posts on the middle line. */
  get posts() { return [-1, 1].map(s => ({ x: this.w / 2 + s * this.W * 0.31, y: this.midY, s })) }

  serve() { this.trail = []; this.knock = [-9, -9]; this.ball = { x: this.w / 2 + (Math.random() - 0.5) * 60, y: this.midY, vx: (Math.random() < 0.5 ? -1 : 1) * 90, vy: 0 } }

  drawStatic(ctx) {
    this.ground(ctx, 'lab')
    // Field lines from hole to hole, and the line across the middle.
    const c = this.w / 2, top = this.sp(this.W / 2, HOLE_Y, 1).y, low = this.sp(this.W / 2, HOLE_Y, 0).y
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(120,110,190,0.25)'
    for (const d of [-230, -120, 120, 230]) { ctx.beginPath(); ctx.moveTo(c, top); ctx.bezierCurveTo(c + d, top + 60, c + d, low - 60, c, low); ctx.stroke() }
    ctx.setLineDash([12, 12])
    seg(ctx, this.w / 2 - this.W / 2 + 12, this.midY, this.w / 2 + this.W / 2 - 12, this.midY, 'rgba(120,110,190,0.45)', 4)
    ctx.setLineDash([])
    for (const pl of PLAYERS) {
      const h = this.sp(this.W / 2, HOLE_Y, pl)
      disc(ctx, h.x, h.y, HOLE + 5, PLAYER_COLOR[pl], 4, false)
      disc(ctx, h.x, h.y, HOLE - 4, C.ink, 0, false)
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.power < 0.1) return
    Object.assign(me, { id, at: { x, y } })
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, { id: null, at: null })
  }

  tick(dt) {
    const b = this.ball, f = this.field
    for (const me of this.p) {
      if (me.at && !this.hold) {
        const dx = me.at.x - b.x, dy = me.at.y - b.y, d = Math.hypot(dx, dy) || 1, a = pull(d)
        b.vx += (dx / d) * a * dt
        b.vy += (dy / d) * a * dt
      }
      me.power = Math.max(0, Math.min(1, me.power + (me.at ? -DRAIN : FILL) * dt))
      if (me.power === 0) Object.assign(me, { id: null, at: null })
    }
    if (this.hold) return
    b.vx *= 1 - DRAG * dt
    b.vy *= 1 - DRAG * dt
    const v = Math.hypot(b.vx, b.vy)
    if (v > MAX) (b.vx *= MAX / v), (b.vy *= MAX / v)
    b.x += b.vx * dt
    b.y += b.vy * dt
    const x0 = f.x + BALL, x1 = f.x + f.w - BALL, y0 = f.y + BALL, y1 = f.y + f.h - BALL
    if (b.x < x0 || b.x > x1) (b.x = Math.max(x0, Math.min(x1, b.x))), (b.vx *= -0.7)
    if (b.y < y0 || b.y > y1) (b.y = Math.max(y0, Math.min(y1, b.y))), (b.vy *= -0.7)
    this.posts.forEach((q, i) => {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1, vn = (b.vx * dx + b.vy * dy) / d
      if (d > BALL + POST || vn >= 0) return
      b.vx -= (dx / d) * (vn * 1.9 - 40)
      b.vy -= (dy / d) * (vn * 1.9 - 40)
      this.knock[i] = this.time
      sfx('tap')
      this.spark(q.x + (dx / d) * POST, q.y + (dy / d) * POST, 0.5)
    })
    this.trail.push({ x: b.x, y: b.y })
    if (this.trail.length > 12) this.trail.shift()
    for (const pl of PLAYERS) {
      const h = this.sp(this.W / 2, HOLE_Y, pl), hx = h.x - b.x, hy = h.y - b.y, far = Math.hypot(hx, hy) || 1
      // The rim slopes: near a hole the ball rolls in, or swings round it when it is fast.
      if (far < HOLE + 22) (b.vx += (hx / far) * 700 * dt), (b.vy += (hy / far) * 700 * dt)
      if (far > HOLE - 6) continue
      b.sunk = this.time
      this.puff(h.x, h.y, '#E8ECF5', 14, 7)
      this.p[pl].score++
      this.hold = true
      Object.assign(b, { x: h.x, y: h.y, vx: 0, vy: 0 })
      sfx('cheer')
      buzz(25)
      this.pop('Clunk!', { size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
      if (this.p[pl].score >= GOAL) return this.finish(pl)
      this.after(1, () => {
        this.hold = false
        this.serve()
      })
    }
  }

  draw(ctx) {
    const b = this.ball
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      if (me.at) {
        // The field: arcs that run from the ball to the magnet, thicker where it pulls harder.
        const dx = me.at.x - b.x, dy = me.at.y - b.y, d = Math.hypot(dx, dy) || 1, way = Math.atan2(-dy, -dx), force = pull(d) / pull(SOFT)
        for (let k = 0; k < 7; k++) {
          const u = 1 - ((k / 7 + this.time * 1.6) % 1)
          ctx.beginPath()
          ctx.arc(me.at.x - dx * u, me.at.y - dy * u, 12 + 26 * Math.sin(u * Math.PI), way - 0.8, way + 0.8)
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8
          ctx.lineWidth = 2 + 5 * force
          ctx.lineCap = 'round'
          ctx.strokeStyle = PLAYER_COLOR[pl]
          ctx.stroke()
        }
        ctx.globalAlpha = 1
        this.magnet(ctx, me.at.x, me.at.y, Math.atan2(b.y - me.at.y, b.x - me.at.x), PLAYER_COLOR[pl])
      }
      const l = this.sp(24, 24, pl), r = this.sp(104, 24, pl), w = 80 * me.power
      box(ctx, Math.min(l.x, r.x), l.y - 8, 80, 16, '#3A3A4A', { stroke: C.ink, line: 3, r: 6 })
      if (w > 4) box(ctx, pl === 0 ? l.x : l.x - w, l.y - 8, w, 16, me.power < 0.25 ? C.red : C.green, { r: 6 })
      const t = this.sp(this.W / 2 + 50, 24, pl)
      label(ctx, `You ${me.score} · them ${this.p[1 - pl].score} · first to ${GOAL}`, t.x, t.y, 16, { angle: a })
    }
    this.posts.forEach((q, i) => { const k = 1 + 0.3 * Math.exp(-(this.time - this.knock[i]) * 9); disc(ctx, q.x, q.y, POST * k, '#FF8F3A', 4); disc(ctx, q.x, q.y, POST * 0.5 * k, '#FFE0A3', 3, false) })
    this.trail.forEach((q, i) => disc(ctx, q.x, q.y, (BALL * i) / 13, `rgba(120,130,170,${i * 0.02})`, 0, false))
    // The ball looks at the stronger pull, and rolls its eyes when both hold it.
    const pulled = this.p.filter(q => q.at)
    blob(ctx, b.x, b.y, Math.max(3, (BALL + 1) * (b.sunk ? 1 - (this.time - b.sunk) * 1.6 : 1)), '#C9D2DE', { angle: this.p[0].at && !this.p[1].at ? 0 : this.p[1].at && !this.p[0].at ? Math.PI : Math.PI / 2, look: pulled[0]?.at ?? null, mood: pulled.length ? 'wow' : 'happy' })
  }

  /** A horseshoe magnet whose tips point along `dir`. */
  magnet(ctx, x, y, dir, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(dir)
    for (const [c, w] of [[C.ink, 19], [color, 12]]) {
      ctx.beginPath()
      ctx.moveTo(20, -15)
      ctx.lineTo(0, -15)
      ctx.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2, true)
      ctx.lineTo(20, 15)
      ctx.lineWidth = w
      ctx.lineCap = 'butt'
      ctx.strokeStyle = c
      ctx.stroke()
    }
    for (const s of [-15, 15]) box(ctx, 16, s - 7, 9, 14, C.white, { stroke: C.ink, line: 2 })
    ctx.restore()
  }
}
