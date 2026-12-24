// Leaf Sweep: autumn leaves cover the yard. Swipe to blow them onto the other side. When the clock runs out,
// whoever has fewer leaves on their side wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label, seg } from '../draw.js'

export const LEAVES = 36, TIME = 40
const PUSH = 0.9, MAX = 900, NEAR = 38, FRICTION = 2.4
const COLORS = ['#E8603F', '#FF8F3A', '#FFC93D', '#C9803F']

/** Leaves on each side: [Blue's, Red's]. Blue's side is the bottom half. */
export const sides = (leaves, midY) => [leaves.filter(l => l.y > midY).length, leaves.filter(l => l.y <= midY).length]

export class LeafSweep extends Scene {
  get hint() { return 'Swipe to blow leaves to the other side · fewer leaves when time is up wins' }

  build() {
    const f = this.field
    this.leaves = Array.from({ length: LEAVES }, (_, k) => ({
      x: f.x + 20 + Math.random() * (f.w - 40), y: f.y + 20 + ((k % 2 ? 0.5 : 0) + Math.random() * 0.5) * (f.h - 40),
      vx: 0, vy: 0, w: 0, z: 0, vz: 0, flip: Math.random() * 6, lift: 0.7 + Math.random() * 0.6, a: Math.random() * 6, c: COLORS[k % COLORS.length],
    }))
    this.fingers = new Map()
    this.left = TIME
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    // A low picket fence between the two yards.
    box(ctx, 6, this.midY - 3, this.w - 12, 6, C.white, { stroke: C.ink, line: 2.5, r: 3 })
    for (let x = 16; x < this.w - 10; x += 24) box(ctx, x - 4, this.midY - 9, 8, 18, C.white, { stroke: C.ink, line: 2.5, r: 4 })
  }

  touchDown(id, x, y, pl) { this.fingers.set(id, { pl, x, y, t: this.time }) }
  touchUp(id) { this.fingers.delete(id) }

  touchMove(id, x, y) {
    const f = this.fingers.get(id)
    if (!f || !this.live || this.over) return
    const dt = Math.max(1 / 120, this.time - f.t), vx = (x - f.x) / dt, vy = (y - f.y) / dt
    const dx = x - f.x, dy = y - f.y, len2 = dx * dx + dy * dy || 1
    let moved = 0
    for (const l of this.leaves) {
      // Distance from the leaf to the finger's path since the last move.
      const t = Math.max(0, Math.min(1, ((l.x - f.x) * dx + (l.y - f.y) * dy) / len2))
      if (Math.hypot(f.x + dx * t - l.x, f.y + dy * t - l.y) > NEAR) continue
      // Each leaf catches the wind differently, goes up and starts to whirl.
      l.vx += vx * PUSH * l.lift
      l.vy += vy * PUSH * l.lift
      l.vz = Math.min(190, l.vz + Math.hypot(vx, vy) * 0.07)
      l.w += ((l.x - f.x) * vy - (l.y - f.y) * vx) * 0.0004 + (Math.random() - 0.5) * 5
      const s = Math.hypot(l.vx, l.vy)
      if (s > MAX) (l.vx *= MAX / s), (l.vy *= MAX / s)
      moved++
    }
    if (moved && Math.random() < 0.3) sfx('tick')
    Object.assign(f, { x, y, t: this.time })
  }

  tick(dt) {
    const f = this.field
    for (const l of this.leaves) {
      l.x += l.vx * dt
      l.y += l.vy * dt
      const k = Math.exp(-FRICTION * dt)
      l.vx *= k
      l.vy *= k
      // In the air it glides and rocks on its way down; on the ground it drags to a stop.
      l.vz -= (l.vz > 0 ? 330 : 110) * dt
      l.z = Math.max(0, l.z + Math.max(-60, l.vz) * dt)
      if (l.z > 0) {
        l.flip += dt * 6
        l.x += Math.sin(l.flip) * l.z * 0.7 * dt
        l.w += Math.cos(l.flip) * 7 * dt
      } else (l.vz = 0), (l.vx *= 1 - 3 * dt), (l.vy *= 1 - 3 * dt), (l.w *= 1 - 7 * dt)
      l.w *= 1 - 0.9 * dt
      l.a += l.w * dt
      if (l.x < f.x + 12) (l.x = f.x + 12), (l.vx = Math.abs(l.vx) * 0.5)
      if (l.x > f.x + f.w - 12) (l.x = f.x + f.w - 12), (l.vx = -Math.abs(l.vx) * 0.5)
      if (l.y < f.y + 12) (l.y = f.y + 12), (l.vy = Math.abs(l.vy) * 0.5)
      if (l.y > f.y + f.h - 12) (l.y = f.y + f.h - 12), (l.vy = -Math.abs(l.vy) * 0.5)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = sides(this.leaves, this.midY)
    sfx('cheer')
    buzz(20)
    this.finish(a === b ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    // Puffs of wind where a finger sweeps.
    for (const f of this.fingers.values()) for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      ctx.arc(f.x, f.y, 16 + k * 9, this.time * 9 + k * 2, this.time * 9 + k * 2 + 1.7)
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.strokeStyle = `rgba(255,255,255,${0.7 - k * 0.18})`
      ctx.stroke()
    }
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const l of this.leaves) {
      const s = 1.12 + l.z / 90, thin = l.z > 0 ? 0.55 + 0.45 * Math.abs(Math.cos(l.flip)) : 1
      ctx.save()
      ctx.translate(l.x + 2 + l.z * 0.3, l.y + 4 + l.z * 0.8)
      ctx.fillStyle = 'rgba(36,33,59,0.18)'
      ctx.beginPath()
      ctx.ellipse(0, 0, 13, 9, l.a, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ctx.save()
      ctx.translate(l.x, l.y)
      ctx.rotate(l.a)
      ctx.scale(s, s * thin)
      seg(ctx, -13, 0, -20, 3, C.ink, 4)
      ctx.beginPath()
      ctx.moveTo(-14, 0)
      for (const [x, y] of [[-9, -7], [-4, -6], [0, -11], [5, -6], [11, -6], [17, 0], [11, 6], [5, 6], [0, 11], [-4, 6], [-9, 7]]) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.fillStyle = l.c
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const [ax, ay, bx, by] of [[-13, 0, 12, 0], [-3, 0, 1, -6], [-3, 0, 1, 6], [4, 0, 8, -3], [4, 0, 8, 3]]) seg(ctx, ax, ay, bx, by, 'rgba(36,33,59,0.4)', 1.6)
      ctx.restore()
    }
    const count = sides(this.leaves, this.midY)
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `${count[pl]} leaves here · them ${count[1 - pl]}`, t.x, t.y, 18, { angle: this.angle(pl), fill: count[pl] <= count[1 - pl] ? '#B6F0A0' : C.white })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 34)
  }
}
