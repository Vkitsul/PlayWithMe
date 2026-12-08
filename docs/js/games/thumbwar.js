// Thumb War: both thumbs wrestle in the ring in the middle. Drag on your side to steer yours; a quick tap lifts it
// and brings it down a moment later. Come down on the other thumb to pin it, but a thumb that is up in the air
// cannot be pinned. First to three pins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, label } from '../draw.js'

const GOAL = 3, R = 28, SPEED = 250, STICK = 55, LIFT = 0.28, REST = 0.5, TAP = 0.22

export class ThumbWar extends Scene {
  get hint() { return 'Drag to move your thumb · tap to slam down on theirs' }

  build() {
    this.ring = { x: this.w / 2, y: this.midY, r: Math.min(this.W * 0.44, this.H * 0.62) }
    this.score = [0, 0]
    this.reset()
  }

  reset() {
    /** Per thumb: position, the steering finger, and when it went up for a slam. */
    this.thumbs = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, this.H - this.ring.r * 0.55, pl), stick: null, up: -9, rest: -9 }))
    this.pause = this.time + 0.6
  }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    const g = this.ring
    circle(ctx, g.x, g.y + 6, g.r + 10)
    ctx.fillStyle = 'rgba(20,20,50,0.25)'
    ctx.fill()
    circle(ctx, g.x, g.y, g.r + 10)
    ctx.fillStyle = '#F2D2A9'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    circle(ctx, g.x, g.y, g.r)
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(36,33,59,0.25)'
    ctx.stroke()
  }

  /** How high the thumb is: 0 on the mat, 1 at the top of a slam. */
  height(th) {
    const e = this.time - th.up
    return e < 0 || e > LIFT ? 0 : Math.sin((e / LIFT) * Math.PI)
  }

  touchDown(id, x, y, pl) {
    const th = this.thumbs[pl]
    if (!th.stick) th.stick = { id, x0: x, y0: y, x, y, t0: this.time }
    else this.slam(pl)
  }

  touchMove(id, x, y, pl) {
    const s = this.thumbs[pl].stick
    if (s?.id === id) Object.assign(s, { x, y })
  }

  touchUp(id, x, y, pl) {
    const th = this.thumbs[pl], s = th.stick
    if (s?.id !== id) return
    th.stick = null
    // A quick tap that barely moved is a slam.
    if (this.time - s.t0 < TAP && Math.hypot(x - s.x0, y - s.y0) < 14) this.slam(pl)
  }

  slam(pl) {
    const th = this.thumbs[pl], t = this.time
    if (!this.live || this.over || t < this.pause || t < th.rest) return
    th.up = t
    th.rest = t + LIFT + REST
    sfx('shoot')
    this.after(LIFT, () => this.down(pl))
  }

  down(pl) {
    if (this.over || this.time < this.pause) return
    const me = this.thumbs[pl], them = this.thumbs[1 - pl]
    buzz(10)
    if (Math.hypot(me.x - them.x, me.y - them.y) > R * 2 || this.height(them) > 0.15) return sfx('tick')
    this.score[pl]++
    this.shake(6)
    sfx('splat')
    buzz(35)
    this.confetti(them.x, them.y, [PLAYER_COLOR[pl], C.yellow, C.white], 22)
    const at = { x: this.W / 2, y: this.H * 0.3 }
    this.pop('Pinned!', { players: [pl], size: 40, color: C.yellow, at, hold: 0.5 })
    this.pop('Squashed!', { players: [1 - pl], size: 36, color: '#FF7A85', at, hold: 0.5 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.pause = Infinity
    this.after(1.2, () => this.reset())
  }

  tick(dt) {
    if (this.time < this.pause) return
    const g = this.ring
    for (const pl of PLAYERS) {
      const th = this.thumbs[pl], s = th.stick
      if (!s) continue
      // The finger is a little joystick: the further from where it landed, the faster the thumb goes.
      const dx = s.x - s.x0, dy = s.y - s.y0, d = Math.hypot(dx, dy)
      if (d < 4) continue
      const v = (SPEED * Math.min(1, d / STICK)) / d
      th.x += dx * v * dt
      th.y += dy * v * dt
      const ox = th.x - g.x, oy = th.y - g.y, o = Math.hypot(ox, oy), lim = g.r - R
      if (o > lim) {
        th.x = g.x + (ox / o) * lim
        th.y = g.y + (oy / o) * lim
      }
    }
    // Thumbs on the mat push each other apart.
    const [a, b] = this.thumbs, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
    if (d < R * 1.6 && !this.height(a) && !this.height(b)) {
      const push = (R * 1.6 - d) / 2
      a.x -= (dx / d) * push
      a.y -= (dy / d) * push
      b.x += (dx / d) * push
      b.y += (dy / d) * push
    }
  }

  draw(ctx) {
    const t = this.time
    // Higher thumbs are drawn last, bigger, over a shadow.
    const order = [...PLAYERS].sort((p, q) => this.height(this.thumbs[p]) - this.height(this.thumbs[q]))
    for (const pl of order) {
      const th = this.thumbs[pl], h = this.height(th)
      circle(ctx, th.x, th.y + 6, R * (1 - h * 0.2))
      ctx.fillStyle = `rgba(20,20,50,${0.25 - h * 0.12})`
      ctx.fill()
      blob(ctx, th.x, th.y - h * 26, R * (1 + h * 0.3), PLAYER_COLOR[pl], { angle: this.angle(pl), look: this.thumbs[1 - pl], blink: t % 3.3 > 3.2 })
    }
    for (const pl of PLAYERS) {
      const th = this.thumbs[pl], s = th.stick, ready = t >= th.rest
      if (s) {
        circle(ctx, s.x0, s.y0, STICK)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.stroke()
      }
      const p = this.sp(this.W / 2, 64, pl)
      label(ctx, ready ? 'Tap to slam' : 'Get ready…', p.x, p.y, 20, { angle: this.angle(pl), alpha: ready ? 0.9 : 0.5 })
    }
    this.drawScore(ctx, this.score, this.H - this.ring.r - 30, 22, this.W - 44)
  }
}
