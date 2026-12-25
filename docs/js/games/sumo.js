// Sumo: push the other blob out of the ring. Touch anywhere in your half and drag like a joystick.
// If a round drags on, the ring closes in. First to 3 rounds.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, circle, seg } from '../draw.js'
import { THREE, View3D, blob, toon, outline } from '../three-kit.js'
import { clampSpeed } from '../physics.js'

const WIN = 3, R = 30, ACCEL = 1500, MAX_V = 520, STICK = 60, CALM = 8, CLOSE = 9, SMALLEST = 0.5

export class Sumo extends Scene {
  get hint() { return 'Drag anywhere in your half to push · out of the ring loses' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.ringR = Math.min(this.W / 2 - 4, this.H * 0.95)
    this.center = { x: this.field.x + this.W / 2, y: this.midY }
    this.blobs = PLAYERS.map(() => this.world.body({ r: R, m: 2, e: 0.7, damping: 2.5, cat: 1, mask: 1 }))
    this.sticks = [null, null]
    this.score = [0, 0]
    this.locked = true
    this.place()
  }

  place() {
    this.safe = this.ringR
    this.clock = 0
    PLAYERS.forEach(pl => Object.assign(this.blobs[pl], this.sp(this.W / 2, this.H - this.ringR * 0.5, pl), { vx: 0, vy: 0 }))
  }

  begin() { this.locked = false }

  drawStatic(ctx) {
    const { center: c, ringR } = this
    this.ground(ctx, 'dojo')
    circle(ctx, c.x, c.y, ringR + 14)
    ctx.fillStyle = '#C9A15B'
    ctx.fill()
    circle(ctx, c.x, c.y, ringR)
    ctx.fillStyle = '#F3D9A4'
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 4
    ctx.stroke()
    circle(ctx, c.x, c.y, ringR + 14)
    ctx.lineWidth = 3
    ctx.stroke()
    // The two start lines.
    for (const pl of PLAYERS) {
      const a = this.sp(this.W / 2 - 22, this.H - this.ringR * 0.18, pl), b = this.sp(this.W / 2 + 22, this.H - this.ringR * 0.18, pl)
      seg(ctx, a.x, a.y, b.x, b.y, C.white, 5)
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    const ring = outline(new THREE.Mesh(new THREE.TorusGeometry(this.ringR + 7, 7, 10, 80), toon('#C9A15B')), [1.01, 1.01, 1.25])
    ring.rotation.x = Math.PI / 2
    v.at(ring, this.center, 5)
    ring.castShadow = true
    v.add(ring)
    this.hoop = ring
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), c = this.center
    if (this.safe < this.ringR) {
      // The part of the ring that is lost already.
      circle(ctx, c.x, c.y, (this.ringR + 12 + this.safe) / 2)
      ctx.lineWidth = this.ringR + 12 - this.safe
      ctx.strokeStyle = '#B5793F'
      ctx.stroke()
    }
    const size = (this.safe + 7) / (this.ringR + 7)
    this.hoop.scale.set(size, size, 1)
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], o = this.blobs[other(pl)], m = this.blobs3[pl]
      v.at(m, b)
      m.look(o.x - b.x, o.y - b.y)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const s = this.sticks[pl]
      if (s) {
        circle(ctx, s.ox, s.oy, STICK)
        ctx.fillStyle = 'rgba(36,33,59,0.12)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(36,33,59,0.35)'
        ctx.lineWidth = 2
        ctx.stroke()
        const dx = s.x - s.ox, dy = s.y - s.oy, l = Math.min(STICK, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1)
        circle(ctx, s.ox + dx * l, s.oy + dy * l, 18)
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.globalAlpha = 0.6
        ctx.fill()
        ctx.globalAlpha = 1
      }
    }
    this.drawScore(ctx, this.score, 34, 28)
  }

  touchDown(id, x, y, pl) {
    if (!this.sticks[pl]) this.sticks[pl] = { id, ox: x, oy: y, x, y }
  }

  touchMove(id, x, y, pl) {
    const s = this.sticks[pl]
    if (s?.id === id) Object.assign(s, { x, y })
  }

  touchUp(id, x, y, pl) {
    if (this.sticks[pl]?.id === id) this.sticks[pl] = null
  }

  tick(dt) {
    if (this.locked) return
    this.clock += dt
    if (this.clock > CALM) {
      if (this.clock - dt <= CALM) this.pop('The ring closes in!', { size: 28, color: C.yellow, hold: 0.4 })
      this.safe = Math.max(this.ringR * SMALLEST, this.safe - CLOSE * dt)
    }
    for (const pl of PLAYERS) {
      const s = this.sticks[pl], b = this.blobs[pl]
      if (s) {
        const dx = s.x - s.ox, dy = s.y - s.oy, l = Math.hypot(dx, dy)
        if (l > 4) {
          const k = (Math.min(l, STICK) / STICK) * ACCEL * dt / l
          b.vx += dx * k
          b.vy += dy * k
        }
      }
      clampSpeed(b, MAX_V)
    }
    const out = PLAYERS.filter(pl => Math.hypot(this.blobs[pl].x - this.center.x, this.blobs[pl].y - this.center.y) > this.safe + 2)
    if (!out.length) return
    this.locked = true
    if (out.length === 2) {
      this.pop('Both out! Again', { size: 34 })
    } else {
      const winner = other(out[0])
      this.score[winner]++
      this.pop('Yorikiri!', { players: [winner], size: 40, color: C.yellow })
      this.pop('Out!', { players: [out[0]], size: 40 })
      const b = this.blobs[out[0]]
      this.confetti(b.x, b.y, [PLAYER_COLOR[winner], C.white, C.yellow], 30)
      buzz(40)
      if (this.score[winner] >= WIN) return this.finish(winner)
    }
    this.after(1.4, () => {
      this.place()
      this.pop(`Round ${this.score[0] + this.score[1] + 1}`, { size: 38, color: C.yellow, hold: 0.4 })
      this.after(0.8, () => (this.locked = false))
    })
  }
}
