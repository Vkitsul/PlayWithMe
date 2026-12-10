// Leaf Sweep: autumn leaves cover the yard. Swipe to blow them onto the other side. When the clock runs out,
// whoever has fewer leaves on their side wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'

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
      vx: 0, vy: 0, a: Math.random() * 6, c: COLORS[k % COLORS.length],
    }))
    this.fingers = new Map()
    this.left = TIME
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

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
      l.vx += vx * PUSH
      l.vy += vy * PUSH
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
      l.a += (Math.abs(l.vx) + Math.abs(l.vy)) * dt * 0.01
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
    for (const l of this.leaves) {
      ctx.save()
      ctx.translate(l.x, l.y)
      ctx.rotate(l.a)
      ctx.beginPath()
      ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2)
      ctx.fillStyle = l.c
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-11, 0)
      ctx.lineTo(11, 0)
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.restore()
    }
    const count = sides(this.leaves, this.midY)
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `🍂 ${count[pl]} on your side`, t.x, t.y, 19, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 34)
  }
}
