// Pancake Flip: flick up to toss your pancake, then tap to catch it as it falls, flat and golden side up. Every full
// turn in the air is a point; caught on its edge or upside down it splats. A harder toss flies longer. 40 seconds.

import { Scene, PLAYERS, Flick, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

const DURATION = 40, PAN_Y = 140, R = 40, G = 1300, SLACK = 0.8

export class PancakeFlip extends Scene {
  get hint() { return 'Flick up to toss · tap to catch it flat · each full turn scores' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.cooks = PLAYERS.map(() => ({ pan: this.W / 2, id: null, flick: new Flick(), hit: -9, cake: this.fresh(this.W / 2) }))
  }

  fresh(x) { return { x, z: 0, vx: 0, vz: 0, rot: 0, spin: 0, flying: false, gone: false, born: this.time ?? 0 } }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const k = this.cooks[pl], c = k.cake, a = this.angle(pl)
      // Seen from above: a big pan on the hob, its handle pointing at the player. It shakes when the pancake lands.
      const k1 = Math.max(0, 1 - (t - k.hit) / 0.4), jolt = Math.sin(k1 * 14) * 5 * k1
      this.facing(ctx, this.W / 2, PAN_Y + 26, pl, () => {
        for (let i = 0; i < 20; i++) {
          const q = (i / 20) * Math.PI * 2, r = 88 + Math.sin(t * 13 + i * 2.1) * 5
          seg(ctx, Math.cos(q) * 78, Math.sin(q) * 78, Math.cos(q) * r, Math.sin(q) * r, i % 2 ? '#5AA9FF' : '#FFB23E', 7)
        }
        ctx.translate(0, jolt)
        seg(ctx, 0, 70, 0, 142, C.ink, 26)
        seg(ctx, 0, 70, 0, 142, '#8A5A3B', 18)
        disc(ctx, 0, 138, 4, C.ink, 0, false)
        disc(ctx, 0, 0, 82, '#4A4560', 4.5)
        disc(ctx, 0, 0, 68, '#5E5878', 0, false)
        for (const [x, y] of [[-38, 30], [44, 18], [30, -44], [-28, -46], [6, 52]]) disc(ctx, x, y, 3 + Math.sin(t * 6 + x) * 1.5, 'rgba(255,224,130,0.8)', 0, false)
        if (c.gone) return
        // Higher is bigger; turning squashes it, the thick edge shows, and the side facing up shows its color.
        const grow = Math.min(1, (t - c.born) / 0.25), size = R * 1.35 * grow * (1 + c.z / 800) * (1 + jolt * 0.012), tilt = Math.cos(c.rot), up = tilt >= 0, flat = Math.max(0.05, Math.abs(tilt))
        if (c.z > 4) {
          ctx.globalAlpha = Math.max(0.12, 0.45 - c.z / 1500)
          disc(ctx, 0, 0, R * (1.35 + c.z / 1200), C.ink, 0, false)
          ctx.globalAlpha = 1
        }
        ctx.translate(0, -c.z * 0.2)
        ctx.rotate(c.lean ?? 0)
        const thick = 13 * (1 - flat * 0.75)
        for (const [dy, fill] of [[thick / 2, '#D9A85C'], [-thick / 2, up ? '#E9A13B' : '#F8E1A8']]) {
          ctx.beginPath()
          for (let q = 0; q < 6.28; q += 0.2) ctx.lineTo(Math.cos(q) * (size + Math.sin(q * 5) * 1.6), dy + Math.sin(q) * (size + Math.sin(q * 5) * 1.6) * flat)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        ctx.translate(0, -thick / 2)
        ctx.scale(1, flat)
        if (up) for (const [dx, dy, r] of [[-0.45, -0.25, 0.16], [0.4, 0.2, 0.13], [-0.1, 0.52, 0.1], [0.3, -0.48, 0.09], [-0.5, 0.35, 0.07]]) disc(ctx, dx * size, dy * size, r * size, '#C97A2A', 0, false)
        // Butter and a contented face on the golden side.
        if (up) {
          for (const s of [-1, 1]) disc(ctx, s * size * 0.2, -size * 0.05, size * 0.065, C.ink, 0, false)
          ctx.beginPath()
          ctx.arc(0, size * 0.04, size * 0.13, 0.2, Math.PI - 0.2)
          ctx.lineWidth = 3
          ctx.stroke()
        }
      })
      const info = this.sp(this.W / 2 + 128, PAN_Y + 40, pl)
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
    c.lean = Math.max(-0.5, Math.min(0.5, v.x / 1500))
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
    k.hit = this.time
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
