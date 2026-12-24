// Doodle Pong: no bats, only your finger. Draw a short line in your half and lift it: the ball bounces off it once, then
// the line is gone. A line is a rubber band: the shorter it is, the tighter, and the faster the ball leaves it. You have one line at a time and it fades by itself. Let the ball past your edge and they score. First
// to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, R = 14, LONG = 125, SHORT = 24, LASTS = 2.5, START = 250, FASTER = 1.05, TOP = 560, EDGE = 44

/** The ball's speed after bouncing off the line a–b, or null while it does not touch it or already leaves it. */
export function bounce(b, p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, k = Math.max(0, Math.min(1, ((b.x - p.x) * dx + (b.y - p.y) * dy) / (dx * dx + dy * dy || 1)))
  const nx = b.x - p.x - k * dx, ny = b.y - p.y - k * dy, d = Math.hypot(nx, ny) || 1, vn = (b.vx * nx + b.vy * ny) / d
  return d > R || vn >= 0 ? null : { vx: b.vx - (2 * vn * nx) / d, vy: b.vy - (2 * vn * ny) / d }
}

/** The same direction at `speed`, but never so flat that the ball only runs from wall to wall. */
export function steer({ vx, vy }, speed) {
  const flat = Math.atan2(Math.abs(vy), Math.abs(vx)), a = Math.max(flat, 0.45)
  return { vx: Math.sign(vx || 1) * Math.cos(a) * speed, vy: Math.sign(vy || 1) * Math.sin(a) * speed }
}

export class DoodlePong extends Scene {
  get hint() { return 'Draw a short line and lift your finger: the ball bounces off it once · shorter lines shoot it faster · first to five' }

  build() {
    this.score = [0, 0]
    this.lines = [null, null]
    this.pens = [null, null]
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) { this.bands = []; this.ghost = []; this.squash = 0; this.ball = { x: this.w / 2, y: this.midY, pace: START, ...steer({ vx: Math.random() - 0.5, vy: pl === 0 ? 1.5 : -1.5 }, START) } }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    // Chalk lines of a court.
    for (const [w, col] of [[7, 'rgba(36,33,59,0.25)'], [3.5, 'rgba(255,255,255,0.85)']]) {
      ctx.beginPath()
      ctx.arc(this.w / 2, this.midY, 58, 0, Math.PI * 2)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
      seg(ctx, this.w / 2 - this.W / 2 + 8, this.midY, this.w / 2 + this.W / 2 - 8, this.midY, col, w)
    }
    for (const pl of PLAYERS) {
      const a = this.sp(0, EDGE, pl), b = this.sp(this.W, EDGE, pl)
      seg(ctx, a.x, a.y, b.x, b.y, C.ink, 11)
      seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 6)
    }
  }

  touchDown(id, x, y, pl) { if (this.live && !this.over && !this.pens[pl]) this.pens[pl] = { id, a: { x, y }, b: { x, y } } }

  touchMove(id, x, y, pl) {
    const pen = this.pens[pl]
    if (pen?.id !== id) return
    // No further than a line may be long, and not into their half.
    const d = Math.hypot(x - pen.a.x, y - pen.a.y), k = Math.min(1, LONG / (d || 1)), ey = pen.a.y + (y - pen.a.y) * k
    pen.b = { x: pen.a.x + (x - pen.a.x) * k, y: pl === 0 ? Math.max(this.midY + 8, ey) : Math.min(this.midY - 8, ey) }
  }

  touchUp(id, x, y, pl) {
    const pen = this.pens[pl]
    if (pen?.id !== id) return
    this.pens[pl] = null
    if (this.over || Math.hypot(pen.b.x - pen.a.x, pen.b.y - pen.a.y) < SHORT) return
    this.lines[pl] = { a: pen.a, b: pen.b, at: this.time }
    sfx('tap')
  }

  tick(dt) {
    const b = this.ball
    this.lines = this.lines.map(l => (l && this.time - l.at < LASTS ? l : null))
    this.bands = this.bands.filter(q => this.time - q.hit < 0.5)
    this.squash *= Math.exp(-9 * dt)
    if (this.hold) return
    this.ghost.push({ x: b.x, y: b.y })
    if (this.ghost.length > 14) this.ghost.shift()
    b.x += b.vx * dt
    b.y += b.vy * dt
    const x0 = this.field.x + R, x1 = this.field.x + this.field.w - R
    if (b.x < x0 || b.x > x1) (b.x = Math.max(x0, Math.min(x1, b.x))), (b.vx *= -1), (this.squash = 0.2)
    for (const pl of PLAYERS) {
      const l = this.lines[pl], v = l && bounce(b, l.a, l.b)
      if (!v) continue
      const long = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y), tight = 1 - (long - SHORT) / (LONG - SHORT)
      b.pace = Math.min(TOP, b.pace * (FASTER + tight * 0.09))
      this.bands.push({ ...l, hit: this.time, x: b.x, y: b.y, vx: Math.sign(b.vx) * 0.5, vy: Math.sign(b.vy), pl })
      this.spark(b.x, b.y, 0.4 + tight * 0.6, PLAYER_COLOR[pl])
      this.squash = 0.35
      Object.assign(b, steer(v, b.pace))
      this.lines[pl] = null
      sfx('hit')
      buzz(8)
    }
    if (Math.abs(b.y - this.midY) < this.H - EDGE) return
    const pl = b.y > this.midY ? 1 : 0
    this.score[pl]++
    this.hold = true
    sfx('boom')
    buzz(20)
    this.pop('Point!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1, () => {
      this.hold = false
      this.serve(1 - pl)
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const l = this.lines[pl], pen = this.pens[pl]
      if (l) {
        ctx.globalAlpha = Math.min(1, (LASTS - this.time + l.at) / 0.6 + 0.2)
        seg(ctx, l.a.x, l.a.y, l.b.x, l.b.y, C.ink, 15)
        seg(ctx, l.a.x, l.a.y, l.b.x, l.b.y, PLAYER_COLOR[pl], 9)
        ctx.globalAlpha = 1
      }
      if (pen) {
        ctx.globalAlpha = 0.45
        seg(ctx, pen.a.x, pen.a.y, pen.b.x, pen.b.y, PLAYER_COLOR[pl], 9)
        ctx.globalAlpha = 1
        // A crayon at the finger.
        ctx.save()
        ctx.translate(pen.b.x, pen.b.y)
        ctx.rotate(this.angle(pl) + 0.6)
        box(ctx, -7, -54, 14, 42, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 3 })
        box(ctx, -7, -42, 14, 16, C.white, { stroke: C.ink, line: 2.5 })
        ctx.beginPath()
        for (const [x, y] of [[-7, -12], [0, 0], [7, -12]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
    // A line that was hit gives way, twangs and fades.
    for (const q of this.bands) {
      const t = this.time - q.hit, o = Math.cos(t * 55) * 26 * Math.exp(-t * 7)
      ctx.globalAlpha = 1 - t / 0.5
      for (const [w, col] of [[14, C.ink], [8, PLAYER_COLOR[q.pl]]]) {
        ctx.beginPath()
        ctx.moveTo(q.a.x, q.a.y)
        ctx.quadraticCurveTo(q.x - q.vx * o, q.y - q.vy * o, q.b.x, q.b.y)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    const b = this.ball
    this.ghost.forEach((q, k) => disc(ctx, q.x, q.y, (R * k) / 15, `rgba(255,201,61,${k * 0.035})`, 0, false))
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(Math.atan2(b.vy ?? 0, b.vx ?? 1))
    ctx.scale(1 - this.squash + (b.pace - START) / 1800, 1 + this.squash)
    disc(ctx, 0, 0, R, C.yellow, 4)
    ctx.restore()
  }
}
