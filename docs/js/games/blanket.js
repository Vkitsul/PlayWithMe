// Bounce Blanket: put two fingers in your half and a blanket is stretched between them. Balls drop in; tilt the blanket
// and bounce them into the basket, which changes sides after every ball that goes in. Too far apart and the blanket
// slips from your hands. First to six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 6, GRAVITY = 520, LONG = 170, SHORT = 30, R = 17, RIM = 34, RIM_Y = 215, KICK = 430, FLOOR = 46

/**
 * Bounces ball `b` off the blanket from (ax, ay) to (bx, by) (y grows upwards) if it just fell through it.
 * It leaves along the mirror of its way in, at KICK or faster. Returns whether it bounced.
 */
export function bounce(b, old, p, q) {
  if (p.x > q.x) [p, q] = [q, p]
  const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy)
  if (d > LONG || d < SHORT) return false
  // The unit normal on the upper side, and how far above the blanket the ball was and is.
  const nx = -dy / d, ny = dx / d, over = (x, y) => (x - p.x) * nx + (y - p.y) * ny
  const along = ((b.x - p.x) * dx + (b.y - p.y) * dy) / d, vn = b.vx * nx + b.vy * ny
  if (along < -6 || along > d + 6 || vn >= 0 || over(old.x, old.y) < 0 || over(b.x, b.y) > R) return false
  const out = Math.max(KICK, -vn)
  b.vx += (out - vn) * nx
  b.vy += (out - vn) * ny
  return true
}

export class BounceBlanket extends Scene {
  get hint() { return 'Hold two fingers to stretch the blanket · tilt it to bounce balls into the basket · first to six' }

  build() {
    this.drops = Array.from({ length: 80 }, () => ({ x: 110 + Math.random() * (this.W - 220), vx: (Math.random() - 0.5) * 40 }))
    this.p = PLAYERS.map(() => ({ n: 0, score: 0, hands: new Map(), ball: null, next: 0, dip: 0, dipV: 0, at: 0.5 }))
  }

  begin() { for (const me of this.p) me.next = this.time + 0.6 }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    this.vista(ctx, 44, false)
  }

  basket(me) { return me.score % 2 ? 42 : this.W - 42 }

  touchDown(id, x, y, pl) { if (this.p[pl].hands.size < 2) this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchMove(id, x, y, pl) { if (this.p[pl].hands.has(id)) this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // The cloth springs back after every bounce.
      me.dipV += (-me.dip * 520 - me.dipV * 7) * dt
      me.dip += me.dipV * dt
      if (!me.ball) {
        if (this.time < me.next) continue
        me.ball = { ...this.drops[me.n++ % this.drops.length], y: this.H - 24, vy: 0 }
      }
      const b = me.ball, old = { x: b.x, y: b.y }
      b.vy -= GRAVITY * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.x < R || b.x > this.W - R) (b.x = Math.max(R, Math.min(this.W - R, b.x))), (b.vx *= -0.6)
      // The middle of the screen is the ceiling, so a ball never leaves its half.
      if (b.y > this.H - R) (b.y = this.H - R), (b.vy = -Math.abs(b.vy) * 0.3)
      const [p, q] = [...me.hands.values()]
      b.a = (b.a ?? 0) + (b.w ?? 0) * dt
      const fell = -b.vy
      if (q && bounce(b, old, p, q)) {
        me.dipV = Math.min(900, 240 + fell)
        me.at = Math.max(0.12, Math.min(0.88, (b.x - p.x) / (q.x - p.x || 1)))
        b.w = b.vx * 0.05
        const s = this.sp(b.x, b.y - R, pl)
        this.puff(s.x, s.y, '#FFFFFF', 8, 5)
        sfx('thud')
        buzz(8)
      }
      if (old.y >= RIM_Y && b.y < RIM_Y && Math.abs(b.x - this.basket(me)) < RIM - 4) {
        me.score++
        Object.assign(me, { ball: null, next: this.time + 0.7 })
        sfx('pop')
        this.pop('In!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.2 })
        if (me.score >= GOAL) return this.finish(pl)
      } else if (b.y < FLOOR) {
        Object.assign(me, { ball: null, next: this.time + 0.7 })
        sfx('splat')
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), x = this.basket(me), l = this.sp(x - RIM, RIM_Y, pl), r = this.sp(x + RIM, RIM_Y, pl), lo = this.sp(x - RIM + 12, RIM_Y - 42, pl), ro = this.sp(x + RIM - 12, RIM_Y - 42, pl)
      ctx.beginPath()
      ctx.moveTo(l.x, l.y)
      ctx.lineTo(lo.x, lo.y)
      ctx.lineTo(ro.x, ro.y)
      ctx.lineTo(r.x, r.y)
      ctx.closePath()
      ctx.fillStyle = '#E0A860'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      this.facing(ctx, x, RIM_Y, pl, () => {
        // The weave of the basket and its rim.
        for (const y of [13, 27]) seg(ctx, -RIM + y * 0.28 + 3, y, RIM - y * 0.28 - 3, y, 'rgba(138,82,48,0.55)', 3)
        for (const u of [-18, -6, 6, 18]) seg(ctx, u * 1.15, 6, u * 0.85, 38, 'rgba(138,82,48,0.55)', 3)
        box(ctx, -RIM - 5, -6, RIM * 2 + 10, 12, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 6 })
        ctx.translate(0, -24 - Math.abs(Math.sin(this.time * 4)) * 6)
        for (const side of [-1, 1]) seg(ctx, side * 9, -7, 0, 3, C.ink, 8), seg(ctx, side * 9, -7, 0, 3, C.yellow, 4)
      })
      const hands = [...me.hands.values()].map(h => this.sp(h.x, h.y, pl))
      if (hands.length === 2) {
        const d = Math.hypot(hands[0].x - hands[1].x, hands[0].y - hands[1].y), ok = d <= LONG && d >= SHORT
        ctx.globalAlpha = ok ? 1 : 0.3
        // It sags between the hands, more when they are close, and dips where the ball landed.
        const down = pl ? -1 : 1, slack = ok ? 26 * (1 - d / LONG) + 5 : 44, cloth = u => [hands[0].x + (hands[1].x - hands[0].x) * u, hands[0].y + (hands[1].y - hands[0].y) * u + down * (slack * 4 * u * (1 - u) + me.dip * Math.max(0, 1 - Math.abs(u - me.at) * 2.2))]
        for (const [w, col, dash] of [[22, C.ink, []], [15, PLAYER_COLOR[pl], []], [15, 'rgba(255,255,255,0.75)', [9, 13]]]) {
          ctx.beginPath()
          for (let u = 0; u <= 1.001; u += 0.05) ctx.lineTo(...cloth(u))
          ctx.setLineDash(dash)
          ctx.lineWidth = w
          ctx.lineCap = dash.length ? 'butt' : 'round'
          ctx.lineJoin = 'round'
          ctx.strokeStyle = col
          ctx.stroke()
        }
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
      for (const h of hands) blob(ctx, h.x, h.y, 16, PLAYER_COLOR[pl], { angle: a, look: me.ball ? this.sp(me.ball.x, me.ball.y, pl) : null })
      if (me.ball) {
        const b = this.sp(me.ball.x, me.ball.y, pl)
        disc(ctx, b.x, b.y, R, C.yellow, 4, false)
        ctx.beginPath()
        ctx.arc(b.x, b.y, R * 0.6, (me.ball.a ?? 0) + Math.PI, (me.ball.a ?? 0) + Math.PI + 2)
        ctx.moveTo(b.x + Math.cos(me.ball.a ?? 0) * R * 0.6, b.y + Math.sin(me.ball.a ?? 0) * R * 0.6)
        ctx.arc(b.x, b.y, R * 0.6, me.ball.a ?? 0, (me.ball.a ?? 0) + 2)
        ctx.lineWidth = 3
        ctx.strokeStyle = C.red
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `In ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}
