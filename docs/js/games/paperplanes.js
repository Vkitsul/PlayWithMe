// Paper Planes: your plane glides across your sky. Hold to climb, let go to dive, and fly it through the rings. Touch
// the ground and you lose a moment relaunching. Most rings in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'

export const TIME = 45, RING = 28, SPEED = 150
const CLIMB = 420, DIVE = 300, MAXV = 190, GROUND = 40

export class PaperPlanes extends Scene {
  get hint() { return 'Hold to climb, let go to dive · fly through the rings · do not touch the ground' }

  build() {
    this.left = TIME
    this.p = PLAYERS.map(() => ({ x: 30, y: this.H * 0.5, vy: 0, hold: null, rings: 0, down: 0, ring: null }))
    for (const pl of PLAYERS) this.newRing(pl)
  }

  newRing(pl) {
    const me = this.p[pl]
    me.ring = { x: (me.x + this.W * (0.35 + Math.random() * 0.35)) % this.W, y: GROUND + 50 + Math.random() * (this.H - GROUND - 110) }
  }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) { this.p[pl].hold = id }
  touchUp(id) { for (const me of this.p) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.down) continue
      me.vy = Math.max(-MAXV, Math.min(MAXV, me.vy + (me.hold !== null ? CLIMB : -DIVE) * dt))
      me.y = Math.min(this.H - 20, me.y + me.vy * dt)
      const x0 = me.x
      me.x = (me.x + SPEED * dt) % this.W
      const passed = x0 <= me.ring.x && me.x >= me.ring.x
      if (passed && Math.abs(me.y - me.ring.y) < RING) {
        me.rings++
        sfx('pop')
        buzz(8)
        this.newRing(pl)
      } else if (passed) this.newRing(pl)
      if (me.y > GROUND) continue
      me.down = this.time + 1
      Object.assign(me, { y: this.H * 0.5, vy: 0 })
      sfx('splat')
      buzz(25)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.p.map(me => me.rings)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), r = this.sp(me.ring.x, me.ring.y, pl)
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.ellipse(0, 0, 9, RING, 0, 0, Math.PI * 2)
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.strokeStyle = C.yellow
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.restore()
      const g = this.sp(this.W / 2, GROUND - 8, pl)
      ctx.fillStyle = '#7CC46B'
      ctx.fillRect(0, pl ? g.y - 12 : g.y - 4, this.w, 16)
      const p = this.sp(me.x, me.y, pl), tilt = Math.atan2(me.vy, SPEED)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a - tilt)
      ctx.globalAlpha = this.time < me.down ? 0.4 : 1
      ctx.beginPath()
      ctx.moveTo(22, 0)
      ctx.lineTo(-16, -11)
      ctx.lineTo(-10, 0)
      ctx.lineTo(-16, 11)
      ctx.closePath()
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
      const s = this.sp(40, this.H - 30, pl)
      label(ctx, `${me.rings}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, this.H - 30)
  }
}
