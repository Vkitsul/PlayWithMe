// Firefly Jar: draw a loop around fireflies to catch them. More in one loop scores far more (two make 4, three
// make 9). Keep the bees out: a bee in the loop stings, the catch flies off and you lose five seconds. One minute.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, label, seg } from '../draw.js'
import { Solo } from '../solo.js'

const TIME = 60, FLIES = 10, STING = 5, R = 9

/** Whether point p is inside the polygon `pts` (even-odd rule). */
export function inside(pts, p) {
  let ok = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) ok = !ok
  }
  return ok
}

export class FireflyJar extends Solo {
  get countdown() { return true }
  get hint() { return 'Draw a loop around fireflies · keep the bees out' }

  build() {
    const a = this.area
    this.zone = { x: a.x + 6, y: a.y + 30, w: a.w - 12, h: a.h - 150 }
    this.jar = { x: this.w / 2, y: a.y + a.h - 62 }
    this.bugs = []
    for (let i = 0; i < FLIES; i++) this.spawn(false)
    for (let i = 0; i < 2; i++) this.spawn(true)
    this.score = 0
    this.caught = 0
    this.penalty = 0
    this.line = null
    this.flying = []
  }

  get left() { return Math.max(0, TIME - this.elapsed - this.penalty) }

  spawn(bee) {
    const b = this.zone
    this.bugs.push({ bee, x: b.x + 20 + Math.random() * (b.w - 40), y: b.y + 20 + Math.random() * (b.h - 40), a: Math.random() * 7, v: bee ? 70 : 45 + Math.random() * 30, born: this.time ?? 0, ph: Math.random() * 7 })
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'forest')
    box(ctx, 0, 0, this.w, this.h, 'rgba(10,12,48,0.62)')
  }

  touchDown(id, x, y) {
    if (!this.live || this.stopped !== undefined) return
    this.line = { id, pts: [{ x, y }] }
  }

  touchMove(id, x, y) {
    const l = this.line
    if (l?.id !== id) return
    const last = l.pts[l.pts.length - 1]
    if (Math.hypot(x - last.x, y - last.y) > 6) l.pts.push({ x, y })
  }

  touchUp(id) {
    const l = this.line
    if (l?.id !== id) return
    this.line = null
    if (l.pts.length < 8) return
    const inLoop = this.bugs.filter(b => inside(l.pts, b))
    if (!inLoop.length) return
    if (inLoop.some(b => b.bee)) {
      this.penalty += STING
      for (const b of inLoop) if (!b.bee) b.a += Math.PI
      const bee = inLoop.find(b => b.bee)
      this.say(`Ouch! -${STING} s`, bee.x, bee.y - 30, { size: 28, color: '#FF5A6B', hold: 0.3 })
      this.shake(5)
      sfx('splat')
      return buzz(30)
    }
    const n = inLoop.length, gain = n * n
    this.score += gain
    this.caught += n
    this.bumpHud()
    this.bugs = this.bugs.filter(b => !inLoop.includes(b))
    for (const b of inLoop) {
      this.flying.push({ x: b.x, y: b.y, t: this.time })
      this.spawn(false)
    }
    // More bees as the jar fills.
    if (this.bugs.filter(b => b.bee).length < 2 + Math.floor(this.caught / 12)) this.spawn(true)
    const c = inLoop.reduce((s, b) => ({ x: s.x + b.x / n, y: s.y + b.y / n }), { x: 0, y: 0 })
    this.say(n > 1 ? `${n} at once! +${gain}` : '+1', c.x, c.y - 20, { size: n > 1 ? 28 : 22, color: C.yellow, hold: 0.25 })
    sfx(n > 2 ? 'cheer' : 'pop')
    buzz(8 + n * 2)
  }

  tick(dt) {
    const b = this.zone, t = this.time
    for (const f of this.bugs) {
      f.a += (Math.sin(t * 1.3 + f.ph) + (Math.random() - 0.5)) * dt * 2
      f.x += Math.cos(f.a) * f.v * dt
      f.y += Math.sin(f.a) * f.v * dt
      if (f.x < b.x + R || f.x > b.x + b.w - R) f.a = Math.PI - f.a
      if (f.y < b.y + R || f.y > b.y + b.h - R) f.a = -f.a
      f.x = Math.max(b.x + R, Math.min(b.x + b.w - R, f.x))
      f.y = Math.max(b.y + R, Math.min(b.y + b.h - R, f.y))
    }
    if (this.left <= 0 && this.stopped === undefined) {
      this.stopped = t
      this.line = null
      this.say('Time!', this.w / 2, this.h / 2, { size: 40, hold: 0.6 })
      this.after(1.4, () => this.finish(this.score))
    }
  }

  draw(ctx) {
    const t = this.time, j = this.jar
    // The jar, glowing brighter as it fills.
    const glow = Math.min(1, this.caught / 40)
    circle(ctx, j.x, j.y, 46 + glow * 14)
    ctx.fillStyle = `rgba(255,230,120,${0.12 + glow * 0.3})`
    ctx.fill()
    box(ctx, j.x - 34, j.y - 38, 68, 80, 'rgba(200,235,255,0.35)', { stroke: C.ink, line: 4, r: 18 })
    box(ctx, j.x - 26, j.y - 50, 52, 14, '#B5763F', { stroke: C.ink, line: 3, r: 5 })
    for (let k = 0; k < Math.min(30, this.caught); k++) {
      const a = k * 2.4, d = (k % 5) * 5
      disc(ctx, j.x + Math.cos(a + t) * d, j.y + 18 - Math.floor(k / 5) * 9 + Math.sin(a + t * 2) * 2, 3.5, '#FFF08A', 0, false)
    }
    label(ctx, `${this.caught}`, j.x, j.y + 2, 20)
    for (const f of this.bugs) {
      if (f.bee) {
        disc(ctx, f.x, f.y, R + 3, C.yellow, 3, false)
        seg(ctx, f.x - 3, f.y - R, f.x - 3, f.y + R, C.ink, 3)
        seg(ctx, f.x + 4, f.y - R + 1, f.x + 4, f.y + R - 1, C.ink, 3)
        for (const s of [-1, 1]) {
          circle(ctx, f.x + s * 5, f.y - R - 4 + Math.sin(t * 40) * 1.5, 6)
          ctx.fillStyle = 'rgba(255,255,255,0.75)'
          ctx.fill()
        }
        continue
      }
      const pulse = 0.6 + 0.4 * Math.sin(t * 5 + f.ph)
      circle(ctx, f.x, f.y, R * 2.6)
      ctx.fillStyle = `rgba(255,240,120,${0.3 * pulse})`
      ctx.fill()
      disc(ctx, f.x, f.y, R * 0.75, '#4A3F78', 2, false)
      disc(ctx, f.x, f.y + R * 0.6, R * 0.8, `rgb(255,${215 + 40 * pulse},${90 + 60 * pulse})`, 2, false)
    }
    for (const f of this.flying) {
      const k = Math.min(1, (t - f.t) / 0.5)
      disc(ctx, f.x + (j.x - f.x) * k, f.y + (j.y - f.y) * k - Math.sin(k * Math.PI) * 60, 5, '#FFF08A', 2, false)
    }
    this.flying = this.flying.filter(f => t - f.t < 0.5)
    const l = this.line
    if (l && l.pts.length > 1) {
      ctx.save()
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.beginPath()
      l.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.strokeStyle = 'rgba(255,240,150,0.9)'
      ctx.lineWidth = 6
      ctx.setLineDash([12, 8])
      ctx.stroke()
      ctx.restore()
    }
    this.drawHud(ctx, this.score, { extra: ['TIME', `${Math.ceil(this.left)}`] })
  }
}
