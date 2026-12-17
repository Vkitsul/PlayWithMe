// Orbit Hop: your blob circles a little planet. Tap to let go and fly off in a straight line; pass close to the next
// planet and its pull catches you. Miss them all and you drift off into space. Each new planet scores, stars too.

import { buzz, sfx } from '../engine.js'
import { C, blob, circle, disc, label } from '../draw.js'
import { Solo } from '../solo.js'

const SPEED = 300, R = 13, FLY = 3.2, GAP = 26, COLORS = ['#FF9E5E', '#7FB2FF', '#B98CFF', '#6CCB5F', '#FF9EC4', '#FFC93D']

export class OrbitHop extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap to let go · fly close to the next planet to be caught' }

  build() {
    const a = this.area
    this.cam = 0
    this.points = 0
    this.planets = []
    this.stars = []
    this.add(this.w / 2, a.y + a.h * 0.72, 30)
    while (this.planets.length < 6) this.more()
    const p = this.planets[0]
    this.me = { on: p, a: -Math.PI / 2, dir: 1, x: 0, y: 0, vx: 0, vy: 0, t0: 0 }
    this.place()
    this.dots = Array.from({ length: 50 }, () => ({ x: Math.random() * this.w, y: Math.random() * this.h * 3, r: Math.random() * 1.8 + 0.6 }))
  }

  add(x, y, r) {
    const p = { x, y, r, color: COLORS[this.planets.length % COLORS.length], spin: Math.random() * 6, n: this.planets.length }
    this.planets.push(p)
    return p
  }

  /** The next planet, higher up, a bit to one side; spacing grows and planets shrink as the run goes on. */
  more() {
    const last = this.planets[this.planets.length - 1], n = this.planets.length, f = this.field
    const r = Math.max(16, 30 - n * 0.6), up = 150 + Math.min(90, n * 5) + Math.random() * 40
    const x = Math.max(f.x + r + 30, Math.min(f.x + f.w - r - 30, last.x + (Math.random() - 0.5) * f.w * 0.8))
    const p = this.add(x, last.y - up, r)
    if (Math.random() < 0.55) this.stars.push({ x: (last.x + p.x) / 2 + (Math.random() - 0.5) * 60, y: (last.y + p.y) / 2, got: false })
  }

  orbit(p) { return p.r + GAP }

  /** Angular speed: the same rim speed on every planet, a little faster each hop. */
  turnRate(p) { return (2.2 + Math.min(1.6, this.points * 0.05)) * 40 / this.orbit(p) }

  place() {
    const m = this.me, p = m.on
    m.x = p.x + Math.cos(m.a) * this.orbit(p)
    m.y = p.y + Math.sin(m.a) * this.orbit(p)
  }

  drawStatic(ctx) {
    const { w, h } = this
    ctx.fillStyle = '#1C2A64'
    ctx.fillRect(0, 0, w, h)
  }

  touchDown() {
    const m = this.me
    if (!this.live || this.dead || !m.on) return
    // Let go along the tangent of the orbit.
    const s = m.dir * SPEED
    m.vx = -Math.sin(m.a) * s
    m.vy = Math.cos(m.a) * s
    m.from = m.on
    m.on = null
    m.t0 = this.time
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    const m = this.me
    if (this.dead) return
    if (m.on) {
      m.a += m.dir * this.turnRate(m.on) * dt
      this.place()
    } else {
      m.x += m.vx * dt
      m.y += m.vy * dt
      for (const p of this.planets) {
        if (p === m.from || Math.hypot(m.x - p.x, m.y - p.y) > this.orbit(p)) continue
        // Caught: keep circling the way we were heading.
        m.on = p
        m.a = Math.atan2(m.y - p.y, m.x - p.x)
        m.dir = (m.x - p.x) * m.vy - (m.y - p.y) * m.vx > 0 ? 1 : -1
        this.place()
        if (p.n > (m.best ?? 0)) {
          this.points += p.n - (m.best ?? 0)
          m.best = p.n
          this.bumpHud()
          this.confetti(p.x, p.y - this.cam, [p.color, C.white, C.yellow], 14)
          sfx('pop')
          buzz(10)
        } else sfx('tick')
        break
      }
      const f = this.field
      if (!m.on && (this.time - m.t0 > FLY || m.x < f.x - 40 || m.x > f.x + f.w + 40 || m.y - this.cam > this.h + 40)) return this.lost()
    }
    for (const s of this.stars) if (!s.got && Math.hypot(s.x - m.x, s.y - m.y) < R + 16) {
      s.got = true
      this.points += 3
      this.bumpHud()
      this.say('+3', s.x, s.y - this.cam - 20, { size: 26, color: C.yellow, hold: 0.2 })
      sfx('beat')
    }
    // The camera follows upward only, keeping the blob in the lower half.
    const want = Math.min(this.cam, (m.on ?? m).y - this.h * 0.62)
    this.cam += (want - this.cam) * Math.min(1, dt * 3)
    while (this.planets[this.planets.length - 1].y > this.cam - this.h) this.more()
  }

  lost() {
    this.dead = true
    this.puff(this.me.x, this.me.y - this.cam, '#FFFFFF', 14, 6)
    sfx('splat')
    this.say('Lost in space!', this.w / 2, this.h / 2, { size: 34, color: '#FF7A85', hold: 0.8 })
    this.after(1.4, () => this.finish(this.points))
  }

  draw(ctx) {
    const t = this.time, cam = this.cam, m = this.me
    for (const d of this.dots) {
      const y = ((d.y - cam * 0.3) % (this.h * 3) + this.h * 3) % (this.h * 3)
      if (y > this.h) continue
      circle(ctx, d.x, y, d.r)
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.3 * Math.sin(t * 2 + d.x)})`
      ctx.fill()
    }
    for (const p of this.planets) {
      const y = p.y - cam
      if (y < -80 || y > this.h + 80) continue
      circle(ctx, p.x, y, this.orbit(p))
      ctx.setLineDash([4, 8])
      ctx.lineWidth = 2
      ctx.strokeStyle = p === m.on ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.22)'
      ctx.stroke()
      ctx.setLineDash([])
      const ringed = p.n % 3 === 2, ring = from => {
        for (const [w, col] of [[9, C.ink], [4, '#FFE3B0']]) {
          ctx.beginPath()
          ctx.ellipse(p.x, y, p.r * 1.5, p.r * 0.42, -0.35, from, from + Math.PI)
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
      }
      if (ringed) ring(Math.PI)
      disc(ctx, p.x, y, p.r, p.color, 4)
      // Craters drift over the planet as it turns; the far side is in the shade.
      ctx.save()
      circle(ctx, p.x, y, p.r - 2)
      ctx.clip()
      for (const [dx, dy, r] of [[-0.4, 0.3, 0.24], [0.5, -0.1, 0.17], [0, -0.55, 0.13], [1.2, 0.4, 0.2]]) {
        circle(ctx, p.x + ((((dx + t * 0.25 + p.spin) % 2.6) + 2.6) % 2.6 - 1.3) * p.r, y + dy * p.r, p.r * r)
        ctx.fillStyle = 'rgba(36,33,59,0.2)'
        ctx.fill()
      }
      circle(ctx, p.x - p.r * 0.35, y - p.r * 0.35, p.r * 1.25)
      ctx.lineWidth = p.r * 0.5
      ctx.strokeStyle = 'rgba(36,33,59,0.16)'
      ctx.stroke()
      ctx.restore()
      if (ringed) ring(0)
    }
    for (const s of this.stars) if (!s.got) label(ctx, '★', s.x, s.y - cam + Math.sin(t * 3 + s.x) * 3, 26, { fill: C.yellow })
    if (!this.dead) blob(ctx, m.x, m.y - cam, R, '#4FB4FF', { look: m.on ? { x: m.on.x, y: m.on.y - cam } : { x: m.x + m.vx, y: m.y - cam + m.vy } })
    this.drawHud(ctx, this.points)
  }
}
