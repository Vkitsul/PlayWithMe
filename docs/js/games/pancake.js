// Pancake Flip: flick up to toss your pancake, then tap to catch it as it falls, flat and golden side up. Every full
// turn in the air is a point; caught on its edge or upside down it splats. A harder toss flies longer. 40 seconds.

import { Scene, PLAYERS, Flick, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label, seg } from '../draw.js'

const DURATION = 40, PAN_Y = 140, R = 40, G = 1300, SLACK = 0.8

export class PancakeFlip extends Scene {
  get hint() { return 'Flick up to toss · tap to catch it flat · each full turn scores' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.cooks = PLAYERS.map(() => ({ pan: this.W / 2, id: null, flick: new Flick(), cake: this.fresh(this.W / 2) }))
  }

  fresh(x) { return { x, z: 0, vx: 0, vz: 0, rot: 0, spin: 0, flying: false, gone: false, born: this.time ?? 0 } }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const k = this.cooks[pl], c = k.cake, a = this.angle(pl), m = this.sp(this.W / 2, PAN_Y, pl)
      // Seen from above: the pan with its handle pointing at the player.
      const h0 = this.sp(this.W / 2, PAN_Y - 50, pl), h1 = this.sp(this.W / 2, PAN_Y - 120, pl)
      seg(ctx, h0.x, h0.y, h1.x, h1.y, C.ink, 18)
      seg(ctx, h0.x, h0.y, h1.x, h1.y, '#8A5A3B', 11)
      ctx.beginPath()
      ctx.arc(m.x, m.y + 5, 62, 0, Math.PI * 2)
      ctx.fillStyle = C.ink
      ctx.fill()
      ctx.beginPath()
      ctx.arc(m.x, m.y, 62, 0, Math.PI * 2)
      ctx.fillStyle = '#4A4560'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(m.x, m.y, 50, 0, Math.PI * 2)
      ctx.fillStyle = '#5E5878'
      ctx.fill()
      if (!c.gone) {
        // Higher is bigger; turning squashes it, and the side facing up shows its color.
        const grow = Math.min(1, (t - c.born) / 0.25), size = R * grow * (1 + c.z / 700), up = Math.cos(c.rot) >= 0
        if (c.z > 4) {
          ctx.beginPath()
          ctx.ellipse(m.x, m.y, R * 0.9, R * 0.9, 0, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(36,33,59,0.3)'
          ctx.fill()
        }
        const lift = this.sp(this.W / 2, PAN_Y + c.z * 0.12, pl)
        ctx.save()
        ctx.translate(lift.x, lift.y)
        ctx.rotate(a)
        ctx.scale(1, Math.max(0.06, Math.abs(Math.cos(c.rot))))
        ctx.beginPath()
        ctx.arc(0, 0, size, 0, Math.PI * 2)
        ctx.fillStyle = up ? '#E9A13B' : '#F8E1A8'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (up) for (const [dx, dy, r] of [[-0.35, -0.2, 0.16], [0.3, 0.1, 0.12], [-0.05, 0.4, 0.1], [0.25, -0.4, 0.08]]) {
          ctx.beginPath()
          ctx.arc(dx * size, dy * size, r * size, 0, Math.PI * 2)
          ctx.fillStyle = '#C97A2A'
          ctx.fill()
        }
        ctx.restore()
      }
      const info = this.sp(this.W / 2 + 110, PAN_Y + 20, pl)
      if (c.flying) label(ctx, `${Math.floor(Math.abs(c.rot) / (Math.PI * 2))}`, info.x, info.y, 34, { fill: C.yellow, angle: a })
    }
    this.drawScore(ctx, this.score, this.H - 110, 22, this.W - 44)
    this.drawClock(ctx, this.timeLeft, DURATION, 34, this.H - 110)
  }

  touchDown(id, x, y, pl) {
    const k = this.cooks[pl], c = k.cake
    // A tap while the pancake comes down catches it right there.
    if (c.flying && c.vz < 0) return this.land(pl)
    if (k.id !== null) return
    k.id = id
    k.flick.reset()
    k.flick.add(this.lp(x, y, pl), this.time)
  }

  touchMove(id, x, y, pl) {
    const k = this.cooks[pl]
    if (k.id !== id) return
    k.flick.add(this.lp(x, y, pl), this.time)
  }

  touchUp(id, x, y, pl) {
    const k = this.cooks[pl], c = k.cake
    if (k.id !== id) return
    k.id = null
    k.flick.add(this.lp(x, y, pl), this.time)
    const v = k.flick.velocity
    if (c.flying || c.gone || v.y < 350) return
    // Local y points away from the player, so an upward flick is positive.
    c.vz = Math.min(1200, v.y * 0.9)
    c.vx = 0
    c.spin = (6 + c.vz * 0.004) * (v.x < 0 ? -1 : 1)
    c.rot = 0
    c.flying = true
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) {
      const k = this.cooks[pl], c = k.cake
      if (!c.flying) {
        if (!c.gone) c.x = k.pan
        continue
      }
      c.vz -= G * dt
      c.z += c.vz * dt
      c.x = Math.max(R, Math.min(this.W - R, c.x + c.vx * dt))
      c.rot += c.spin * dt
      if (c.z <= 0 && c.vz < 0) this.land(pl)
    }
    if (this.timeLeft <= 0) this.finish(leader(this.score))
  }

  land(pl) {
    const k = this.cooks[pl], c = k.cake, p = this.sp(c.x, PAN_Y + 10, pl)
    c.flying = false
    c.z = 0
    const turns = Math.abs(c.rot) / (Math.PI * 2), off = Math.abs(Math.atan2(Math.sin(c.rot), Math.cos(c.rot)))
    if (off < SLACK) {
      const points = Math.round(turns) + (Math.round(turns) >= 3 ? 1 : 0)
      c.rot = 0
      this.score[pl] += points
      if (points) this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 8 + points * 4)
      this.pop(points ? `${Math.round(turns)} flip${points > 1 ? 's' : ''}! +${points}` : 'Plop', { players: [pl], at: { x: this.W / 2, y: PAN_Y + 120 }, size: 30, color: C.yellow, hold: 0.2 })
      sfx(points ? 'pop' : 'tap')
      return buzz(points ? 18 : 6)
    }
    c.gone = true
    this.puff(p.x, p.y, '#F8E1A8', 12, 7)
    this.pop(off > Math.PI - SLACK ? 'Wrong side!' : 'Splat!', { players: [pl], at: { x: this.W / 2, y: PAN_Y + 120 }, size: 30, color: C.red, hold: 0.2 })
    sfx('splat')
    buzz(20)
    this.after(0.8, () => (k.cake = this.fresh(k.pan)))
  }
}
