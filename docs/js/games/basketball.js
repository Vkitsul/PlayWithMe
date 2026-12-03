// Basketball on one court, seen from above. Each half has a hoop near its end; you shoot at the
// hoop in the other player's half. There is one ball: you may pick it up only when it is in your
// half and on the ground (never in the air). Touch it, pull back and let go to shoot an arc.
// Height is faked: the ball grows as it rises and its shadow stays on the floor.
// 60 seconds; shots from behind your own 3-point line score 3.

import { Scene, PLAYERS, other, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, label, circle } from '../draw.js'
import { THREE, View3D, ball, block, toon, outline, rolling, canvasTexture } from '../three-kit.js'

const DURATION = 60, SHOT_CLOCK = 8
const BALL_R = 11, RING_R = 24, HOOP_Y = 64, Z_HOOP = 60, BOARD_HALF = 36, GRAV = 900
const MAX_PULL = 180, LIFT = 600, HAND = 18

export class Basketball extends Scene {
  get hint() { return 'Grab the ball in your half · pull back and let go · score in their hoop' }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, held: null, shooter: null, points: 2, idle: 0, scale: 1 }
    this.locked = false
    this.give(Math.random() < 0.5 ? 0 : 1)
  }

  /** Puts the ball on the floor in `pl`'s half, ready to pick up. */
  give(pl) {
    // In front of the 3-point line, so restarts are worth 2.
    Object.assign(this.ball, this.sp(this.W / 2, this.H * 0.62, pl), { z: 0, vx: 0, vy: 0, vz: 0, held: null, shooter: null, idle: 0 })
    this.ball.scale = 0.2
    this.tween(this.ball, 'scale', 1, 0.25)
  }

  side() { return this.ball.y > this.midY ? 0 : 1 }
  /** Hoop in `pl`'s half (the one the other player shoots at). */
  hoop(pl) { return this.sp(this.W / 2, HOOP_Y, pl) }
  inAir() { return this.ball.z > 0.5 || this.ball.vz > 0 }

  // MARK: Drawing

  drawStatic(ctx) {
    const { W, H, field: f } = this
    for (let x = 0, k = 0; x < this.w; x += 22, k++) {
      ctx.fillStyle = k % 2 ? '#E8A866' : '#E0A05E'
      ctx.fillRect(x, 0, 22, this.h)
    }
    const chalk = 'rgba(255,255,255,0.9)'
    box(ctx, f.x, f.y, f.w, f.h, null, { stroke: chalk, line: 4, r: 8 })
    seg(ctx, f.x, this.midY, f.x + f.w, this.midY, chalk, 4)
    circle(ctx, f.x + W / 2, this.midY, 50)
    ctx.strokeStyle = chalk
    ctx.lineWidth = 4
    ctx.stroke()
    for (const pl of PLAYERS) {
      this.local(ctx, pl, () => {
        box(ctx, W / 2 - 52, 0, 104, 134, PLAYER_COLOR[pl] + '55', { stroke: chalk, line: 4 })
        circle(ctx, W / 2, 134, 52)
        ctx.strokeStyle = chalk
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.save()
        ctx.setLineDash([12, 9])
        seg(ctx, 0, H * 0.5, W, H * 0.5, chalk, 3)
        ctx.restore()
      })
      const t = this.sp(26, this.H * 0.5 - 14, pl)
      label(ctx, '3 PT', t.x, t.y, 12, { angle: this.angle(pl), outline: null, fill: 'rgba(255,255,255,0.8)' })
    }
  }

  build3D() {
    const v = new View3D(this)
    const seams = canvasTexture(256, 128, (c, w, h) => {
      c.fillStyle = C.orange
      c.fillRect(0, 0, w, h)
      c.strokeStyle = C.ink
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(0, h / 2); c.lineTo(w, h / 2)
      for (const x of [0.25, 0.75]) { c.moveTo(w * x, 0); c.lineTo(w * x, h) }
      for (const x of [0, 0.5]) { c.moveTo(w * x + w * 0.12, 0); c.quadraticCurveTo(w * x + w * 0.25, h / 2, w * x + w * 0.12, h) }
      c.stroke()
    })
    this.ball3 = v.add(ball(C.orange, BALL_R, seams))
    this.roll3 = rolling(this.ball3, BALL_R)
    this.trail3 = v.trail('#FFC93D', BALL_R)
    const net = new THREE.MeshBasicMaterial({ color: '#FFFFFF', wireframe: true })
    for (const pl of PLAYERS) {
      const h = this.hoop(pl)
      const ring = outline(new THREE.Mesh(new THREE.TorusGeometry(RING_R, 3, 10, 40), toon(C.orange)), [1.04, 1.04, 1.6])
      ring.rotation.x = Math.PI / 2
      ring.castShadow = true
      v.add(v.at(ring, h, Z_HOOP))
      const netMesh = new THREE.Mesh(new THREE.CylinderGeometry(RING_R, RING_R * 0.6, 26, 12, 2, true), net)
      v.add(v.at(netMesh, h, Z_HOOP - 13))
      // Backboard and its pole, behind the ring.
      const back = this.sp(this.W / 2, HOOP_Y - RING_R - 10, pl)
      const board = block('#FFFFFF', BOARD_HALF * 2, 54, 6)
      v.add(v.at(board, back, Z_HOOP - 12))
      const square = block(PLAYER_COLOR[pl], 30, 22, 7)
      v.add(v.at(square, back, Z_HOOP - 2))
      v.add(v.at(block('#8E95A8', 8, Z_HOOP - 12, 8), this.sp(this.W / 2, HOOP_Y - RING_R - 16, pl)))
    }
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.ball
    v.at(this.ball3, b, b.z)
    this.trail3(b, b.z)
    this.ball3.scale.setScalar(b.scale)
    this.roll3(b)
    v.draw(ctx)
    if (b.held?.pull) this.drawAim(ctx)
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      const s = this.sp(this.W - 34, this.H - 44, pl)
      label(ctx, String(this.score[pl]), s.x, s.y, 50, { fill: PLAYER_COLOR[pl], angle })
      const t = this.sp(40, this.H - 44, pl)
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), t.x, t.y, 24, { angle, fill: this.timeLeft <= 10 ? C.yellow : C.white })
    }
    // Shot clock: counts down next to an idle ball.
    if (!this.inAir() && !this.locked && b.idle > SHOT_CLOCK - 5) {
      const pl = this.side(), p = this.sp(this.lp(b.x, b.y, pl).x, this.lp(b.x, b.y, pl).y + 30, pl)
      label(ctx, String(Math.ceil(SHOT_CLOCK - b.idle)), p.x, p.y, 20, { angle: this.angle(pl), fill: C.yellow })
    }
  }

  /** Pull line back to the finger, and dots for the first part of the flight. */
  drawAim(ctx) {
    const b = this.ball, h = b.held
    seg(ctx, b.x, b.y, h.x, h.y, 'rgba(36,33,59,0.35)', 3)
    const v = this.launch(h)
    if (!v) return
    for (let k = 1; k <= 7; k++) {
      const t = k * 0.06, z = HAND + v.vz * t - (GRAV * t * t) / 2
      circle(ctx, b.x + v.vx * t, b.y + v.vy * t, 3 + z / 40)
      ctx.fillStyle = `rgba(255,255,255,${0.9 - k * 0.1})`
      ctx.fill()
    }
  }

  // MARK: Input

  touchDown(id, x, y, pl) {
    const b = this.ball
    if (this.locked || b.held || this.inAir() || this.side() !== pl) return
    if (Math.hypot(x - b.x, y - b.y) > BALL_R + 30) return
    b.held = { pl, id, sx: x, sy: y, x, y, pull: false }
    b.vx = b.vy = 0
    buzz(8)
  }

  touchMove(id, x, y) {
    const h = this.ball.held
    if (h?.id !== id) return
    Object.assign(h, { x, y, pull: Math.hypot(h.sx - x, h.sy - y) > 8 })
  }

  touchUp(id, x, y, pl) {
    const b = this.ball, h = b.held
    if (h?.id !== id) return
    h.x = x
    h.y = y
    const v = this.launch(h)
    b.held = null
    if (!v) return
    Object.assign(b, { vx: v.vx, vy: v.vy, vz: v.vz, z: HAND, shooter: pl, idle: 0 })
    // Behind your own 3-point line (the half nearer your edge) a basket is worth 3.
    b.points = this.lp(b.x, b.y, pl).y < this.H * 0.5 ? 3 : 2
    buzz(15)
  }

  /** Shot velocity for a pull, or null if the pull is too small. Pull back to shoot forward. */
  launch(h) {
    const dx = h.sx - h.x, dy = h.sy - h.y, len = Math.hypot(dx, dy)
    if (len < 10) return null
    const power = Math.min(len, MAX_PULL) / MAX_PULL, speed = 120 + power * 560
    return { vx: (dx / len) * speed, vy: (dy / len) * speed, vz: LIFT }
  }

  // MARK: Physics

  tick(dt) {
    const b = this.ball
    this.timeLeft -= dt
    if (this.timeLeft <= 0 && !this.inAir() && !this.locked) {
      this.finish(leader(this.score))
      return
    }
    if (b.held || this.locked) {
      if (b.held) this.idleCheck(dt)
      return
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (this.inAir()) {
      const z0 = b.z
      b.vz -= GRAV * dt
      b.z += b.vz * dt
      for (const pl of PLAYERS) this.hoopContact(pl, z0)
      if (b.z <= 0) {
        b.z = 0
        if (b.vz < -140) {
          b.vz = -b.vz * 0.45
          b.vx *= 0.8
          b.vy *= 0.8
          buzz(6)
        } else b.vz = 0
      }
    } else {
      const f = Math.exp(-1.6 * dt)
      b.vx *= f
      b.vy *= f
      if (Math.hypot(b.vx, b.vy) < 6) b.vx = b.vy = 0
    }
    // The court's edges bounce the ball back.
    const f = this.field, minX = f.x + BALL_R, maxX = f.x + f.w - BALL_R, minY = f.y + BALL_R, maxY = f.y + f.h - BALL_R
    if (b.x < minX || b.x > maxX) {
      b.x = Math.max(minX, Math.min(maxX, b.x))
      b.vx = -b.vx * 0.6
    }
    if (b.y < minY || b.y > maxY) {
      b.y = Math.max(minY, Math.min(maxY, b.y))
      b.vy = -b.vy * 0.6
    }
    this.idleCheck(dt)
  }

  /** Rim, backboard and basket for the hoop in `pl`'s half, given the height before this step. */
  hoopContact(pl, z0) {
    const b = this.ball, h = this.hoop(pl)
    const l = this.lp(b.x, b.y, pl), v = this.sv(b.vx, b.vy, pl)
    // Backboard: a wall behind the ring, from just under the rim to well above it.
    const boardY = HOOP_Y - RING_R - 10
    if (v.y < 0 && l.y - BALL_R < boardY && l.y > boardY - 20 && Math.abs(l.x - this.W / 2) < BOARD_HALF + BALL_R && b.z > Z_HOOP - 12 && b.z < Z_HOOP + 55) {
      Object.assign(b, this.sp(l.x, boardY + BALL_R, pl))
      const nv = this.sv(v.x * 0.8, -v.y * 0.55, pl)
      b.vx = nv.x
      b.vy = nv.y
      buzz(10)
    }
    if (!(z0 >= Z_HOOP && b.z < Z_HOOP)) return
    const d = Math.hypot(b.x - h.x, b.y - h.y)
    if (d < RING_R - BALL_R * 0.45) this.basket(pl)
    else if (d < RING_R + BALL_R * 0.8) {
      // Off the rim: up and away from the ring's middle.
      const nx = (b.x - h.x) / (d || 1), ny = (b.y - h.y) / (d || 1)
      const sp = Math.hypot(b.vx, b.vy) * 0.4 + 70
      b.z = Z_HOOP
      b.vz = Math.abs(b.vz) * 0.45 + 60
      b.vx = nx * sp + (Math.random() - 0.5) * 60
      b.vy = ny * sp + (Math.random() - 0.5) * 60
      buzz(15)
    }
  }

  basket(defender) {
    const b = this.ball, scorer = other(defender), h = this.hoop(defender)
    this.score[scorer] += b.points
    this.locked = true
    Object.assign(b, { x: h.x, y: h.y, vx: 0, vy: 0, vz: 0, z: Z_HOOP - 1 })
    this.tween(b, 'z', 0, 0.3)
    this.confetti(h.x, h.y, [PLAYER_COLOR[scorer], C.white, C.yellow], b.points === 3 ? 44 : 26)
    this.pop(b.points === 3 ? 'THREE!' : 'SWISH!', { players: [scorer], size: 46, color: C.yellow, hold: 0.5 })
    this.pop(`+${b.points}`, { players: [defender], size: 36, hold: 0.4 })
    buzz(40)
    this.after(1.1, () => {
      this.locked = false
      this.give(defender)
    })
  }

  /** A ball left still in one half for too long goes to the other player. */
  idleCheck(dt) {
    const b = this.ball
    if (this.inAir() || Math.hypot(b.vx, b.vy) > 6) {
      b.idle = 0
      return
    }
    b.idle += dt
    if (b.idle < SHOT_CLOCK) return
    const pl = this.side()
    this.pop('Shot clock!', { players: [pl], size: 34 })
    this.give(other(pl))
  }
}
