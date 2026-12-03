// Pinball Duel: one table, two flippers each, and a slope on both sides that rolls the ball towards whoever is
// nearer. Touch the left or right of your half for that flipper. First to 5.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, seg, circle, label } from '../draw.js'
import { THREE, View3D, ball, puck, toon, outline, topSticker } from '../three-kit.js'
import { speed, clampSpeed } from '../physics.js'

const WIN = 5, BALL_R = 12, VMAX = 960, SLOPE = 330, FLIP_R = 8, PIVOT_Y = 74, REST = -0.5, UP = 0.55, SPIN = 17, EXTRA_AFTER = 14

export class PinballDuel extends Scene {
  get hint() { return 'Tap left or right for your flippers · keep the ball out of your gap' }

  build() {
    this.score = [0, 0]
    const f = this.field, W = this.W
    this.pivotX = W * 0.235
    this.len = W * 0.5 - this.pivotX - 21
    this.balls = [0, 1, 2].map(() => this.world.body({ r: BALL_R, m: 1, e: 0.42, on: false }))
    const R = Math.min(30, W * 0.08)
    /** Bumpers come in pairs facing each other, so both halves are the same. */
    const spots = [[W / 2, this.H, R * 1.15], ...[[0.22, 0.97, R], [0.36, 0.62, R * 0.72], [0.82, 0.74, R * 0.72]].flatMap(([u, k, r]) => PLAYERS.map(pl => [u * W, k * this.H, r, pl]))]
    this.bumpers = spots.map(([x, y, r, pl = 0], i) => Object.assign(this.world.body({ ...this.sp(x, y, pl), r, m: Infinity, e: 1.5 }), { bumpAt: -9, tint: i ? [C.teal, C.orange, C.pink][Math.floor((i - 1) / 2)] : C.yellow }))
    this.world.seg(f.x, f.y, f.x, f.y + f.h)
    this.world.seg(f.x + W, f.y, f.x + W, f.y + f.h)
    this.flippers = PLAYERS.flatMap(pl => [-1, 1].map(side => ({ pl, side, a: REST, fingers: new Set() })))
    for (const pl of PLAYERS) for (const x of [0, W]) {
      const px = x ? W - this.pivotX : this.pivotX
      this.wall(x, PIVOT_Y + 86, px, PIVOT_Y, pl)
      this.wall(px, PIVOT_Y, x ? W - 24 : 24, -70, pl)
    }
    // The flippers move between the steps of the physics, or a fast ball would pass through them.
    const step = this.world.step.bind(this.world)
    this.world.step = dt => {
      for (let i = 0; i < 4; i++) {
        this.turnFlippers(dt / 4)
        step(dt / 4)
      }
    }
  }

  begin() { this.serve(this.balls[0], Math.random() < 0.5 ? 0 : 1) }

  serve(b, to) {
    const v = this.sv((Math.random() - 0.5) * 320, -120, to)
    // Off to one side of the middle bumper.
    Object.assign(b, { on: true, x: this.w / 2 + (Math.random() < 0.5 ? -1 : 1) * this.W * 0.2, y: this.midY, vx: v.x, vy: v.y, born: this.time })
    this.puff(b.x, b.y, C.white, 12, 6)
    this.quietSince = this.time
  }

  pivot(fl) { return this.sp(fl.side < 0 ? this.pivotX : this.W - this.pivotX, PIVOT_Y, fl.pl) }

  tip(fl) {
    const x = (fl.side < 0 ? this.pivotX : this.W - this.pivotX) - fl.side * Math.cos(fl.a) * this.len
    return this.sp(x, PIVOT_Y + Math.sin(fl.a) * this.len, fl.pl)
  }

  turnFlippers(dt) {
    for (const fl of this.flippers) {
      const before = this.tip(fl), to = fl.fingers.size ? UP : REST
      fl.a += Math.max(-SPIN * dt, Math.min(SPIN * dt, to - fl.a))
      const p = this.pivot(fl), q = this.tip(fl), vx = (q.x - before.x) / dt, vy = (q.y - before.y) / dt
      for (const b of this.balls) if (b.on) this.hitFlipper(b, p, q, vx, vy)
    }
  }

  hitFlipper(b, p, q, tvx, tvy) {
    const ex = q.x - p.x, ey = q.y - p.y
    const t = Math.max(0, Math.min(1, ((b.x - p.x) * ex + (b.y - p.y) * ey) / (ex * ex + ey * ey)))
    const dx = b.x - p.x - ex * t, dy = b.y - p.y - ey * t, d = Math.hypot(dx, dy)
    if (d >= b.r + FLIP_R || d === 0) return
    const nx = dx / d, ny = dy / d
    b.x += nx * (b.r + FLIP_R - d)
    b.y += ny * (b.r + FLIP_R - d)
    const vn = (b.vx - tvx * t) * nx + (b.vy - tvy * t) * ny
    if (vn >= 0) return
    b.vx -= 1.35 * vn * nx
    b.vy -= 1.35 * vn * ny
    if (vn < -260) this.impact(b.x - nx * b.r, b.y - ny * b.r, -vn, b, null)
  }

  impact(x, y, v, a, b) {
    super.impact(x, y, v, a, b)
    const bumper = [a, b].find(o => this.bumpers.includes(o))
    if (bumper && this.time - bumper.bumpAt > 0.1) {
      bumper.bumpAt = this.time
      bumper.kick = true
      this.spark(x, y, 0.8, bumper.tint)
    }
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#4A2FA0'
    ctx.fillRect(0, 0, this.w, this.h)
    const f = this.field, cx = this.w / 2
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(cx, this.midY)
      ctx.lineTo(cx + Math.cos(a) * this.h, this.midY + Math.sin(a) * this.h)
      ctx.lineTo(cx + Math.cos(a + 0.17) * this.h, this.midY + Math.sin(a + 0.17) * this.h)
      ctx.fillStyle = 'rgba(255,255,255,0.045)'
      ctx.fill()
    }
    for (const [r, style] of [[92, 'rgba(255,201,61,0.5)'], [70, 'rgba(255,255,255,0.16)']]) {
      circle(ctx, cx, this.midY, r)
      ctx.lineWidth = 6
      ctx.strokeStyle = style
      ctx.stroke()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // The gap, and the ramps leading to the flippers.
      ctx.beginPath()
      ctx.moveTo(this.pivotX, PIVOT_Y)
      ctx.lineTo(this.W - this.pivotX, PIVOT_Y)
      ctx.lineTo(this.W - 24, -80)
      ctx.lineTo(24, -80)
      ctx.fillStyle = '#1F1350'
      ctx.fill()
      ctx.fillStyle = PLAYER_COLOR[pl] + '40'
      ctx.fill()
      for (const x of [0, this.W]) {
        const px = x ? this.W - this.pivotX : this.pivotX
        ctx.beginPath()
        ctx.moveTo(x ? this.W + 20 : -20, PIVOT_Y + 98)
        ctx.lineTo(x, PIVOT_Y + 86)
        ctx.lineTo(px, PIVOT_Y)
        ctx.lineTo(x ? this.W - 24 : 24, -80)
        ctx.lineTo(x ? this.W + 20 : -20, -80)
        ctx.fillStyle = '#35217A'
        ctx.fill()
      }
      for (let k = 0; k < 3; k++) {
        seg(ctx, this.W / 2 - 22, 190 + k * 30, this.W / 2, 176 + k * 30, 'rgba(255,255,255,0.16)', 7)
        seg(ctx, this.W / 2 + 22, 190 + k * 30, this.W / 2, 176 + k * 30, 'rgba(255,255,255,0.16)', 7)
      }
    })
    for (const x of [f.x, f.x + this.W]) seg(ctx, x, 0, x, this.h, C.ink, 6)
  }

  build3D() {
    const v = new View3D(this)
    this.balls3 = this.balls.map(() => v.add(ball('#D9DEEA', BALL_R)))
    this.trails3 = this.balls.map(() => v.trail('#FFFFFF', BALL_R * 0.8, 10))
    this.bumpers3 = this.bumpers.map(b => {
      const g = puck('#FFFDF7', b.r, 16), cap = puck(b.tint, b.r * 0.74, 10, topSticker(b.tint, '★'))
      cap.position.y = 15
      g.add(cap)
      return v.add(v.at(g, b))
    })
    this.flippers3 = this.flippers.map(fl => {
      const m = outline(new THREE.Mesh(new THREE.CapsuleGeometry(FLIP_R, this.len, 6, 16), toon(PLAYER_COLOR[fl.pl])), [1.28, 1.05, 1.28])
      m.rotation.z = Math.PI / 2
      m.position.x = this.len / 2
      m.castShadow = true
      const g = new THREE.Group(), pin = puck('#FFFDF7', 6, 20)
      pin.position.y = -6
      g.add(m, pin)
      return v.add(g)
    })
    for (const pl of PLAYERS) for (const x of [0, this.W]) {
      const px = x ? this.W - this.pivotX : this.pivotX
      v.wall(PLAYER_COLOR[pl], this.sp(x, PIVOT_Y + 86, pl), this.sp(px, PIVOT_Y, pl), 10, 16)
    }
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.balls.forEach((b, i) => {
      this.balls3[i].visible = b.on
      v.at(this.balls3[i], b)
      this.trails3[i](b, 0, b.on && speed(b) > 260)
    })
    this.bumpers.forEach((b, i) => {
      const k = t - b.bumpAt, s = k < 0.35 ? 1 + 0.22 * Math.exp(-9 * k) * Math.cos(30 * k) : 1
      this.bumpers3[i].scale.set(s, 2 - s, s)
      this.bumpers3[i].rotation.y = Math.sin(t * 1.5 + i) * 0.3
    })
    this.flippers.forEach((fl, i) => {
      const p = this.pivot(fl), q = this.tip(fl)
      v.at(this.flippers3[i], p, 9)
      this.flippers3[i].rotation.y = -Math.atan2(q.y - p.y, q.x - p.x)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 6, pl)
      label(ctx, `${this.score[pl]} : ${this.score[other(pl)]}`, p.x, p.y, 30, { angle: this.angle(pl) })
    }
  }

  flipper(x, y, pl) { return this.flippers[pl * 2 + (this.lp(x, y, pl).x < this.W / 2 ? 0 : 1)] }

  touchDown(id, x, y, pl) {
    this.flipper(x, y, pl).fingers.add(id)
    buzz(8)
  }

  touchMove(id, x, y, pl) {
    // A finger sliding across takes the other flipper.
    const fl = this.flipper(x, y, pl)
    if (fl.fingers.has(id)) return
    for (const o of this.flippers) o.fingers.delete(id)
    fl.fingers.add(id)
  }

  touchUp(id) { for (const fl of this.flippers) fl.fingers.delete(id) }

  tick(dt) {
    for (const b of this.bumpers) b.kick = false
    for (const b of this.balls) {
      if (!b.on) continue
      const d = (b.y - this.midY) / this.H
      b.vy += (Math.sign(d) * SLOPE * 0.55 + d * SLOPE) * dt
      // Never let it balance in the middle or bounce up and down forever.
      if (Math.abs(b.vx) < 14) b.vx += (Math.random() - 0.5) * 40
      const near = this.bumpers.find(o => this.time - o.bumpAt < dt * 1.5 && Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r + 14)
      if (near && speed(b) < 430) {
        const s = 430 / (speed(b) || 1)
        b.vx *= s
        b.vy *= s
      }
      clampSpeed(b, VMAX)
      const gap = PLAYERS.find(pl => this.lp(b.x, b.y, pl).y < -BALL_R)
      if (gap !== undefined) this.goal(b, gap)
      if (this.over) return
    }
    // Extra balls wake up a rally that goes on too long.
    const spare = this.balls.find(b => !b.on)
    if (this.time - this.quietSince > EXTRA_AFTER && spare) {
      this.pop('Extra ball!', { size: 36, color: C.yellow })
      this.serve(spare, Math.random() < 0.5 ? 0 : 1)
    }
  }

  goal(b, loser) {
    const pl = other(loser), p = this.sp(this.W / 2, 40, loser)
    b.on = false
    this.score[pl]++
    this.quietSince = this.time
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 34)
    buzz(40)
    this.pop('Point!', { players: [pl], color: C.yellow })
    if (this.score[pl] >= WIN) return this.finish(pl)
    if (this.balls.every(o => !o.on)) this.after(1, () => { if (!this.over) this.serve(this.balls[0], loser) })
  }
}
