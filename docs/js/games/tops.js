// Spinning Tops: rub to wind your top up, then drag to steer it round the bowl and flick to ram the other one.
// Whoever topples or flies out loses the round. First to 3.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, toon } from '../three-kit.js'

const WIN = 3, R = 25, WIND = 2.6, RUB = 2600, STICK = 52, PUSH = 620, RAM = 430, OUT = 560

export class SpinningTops extends Scene {
  get hint() { return 'Rub to wind up · drag to steer · flick to ram' }

  build() {
    this.score = [0, 0]
    this.bowl = Math.min(this.W / 2 - 2, this.H * 0.68)
    this.c = { x: this.w / 2, y: this.midY }
    this.state = 'wait'
    this.p = PLAYERS.map(() => ({ stick: null }))
    this.fresh()
  }

  fresh() {
    PLAYERS.forEach(pl => Object.assign(this.p[pl], { ...this.sp(this.W / 2, this.H - this.bowl * 0.55, pl), vx: 0, vy: 0, spin: 0, rub: 0, a: 0, down: null, high: 60, out: null, rammed: -9 }))
  }

  begin() { this.wind() }

  wind() {
    this.state = 'wind'
    this.t0 = this.time
    this.pop('Rub!', { size: 44, color: C.yellow, hold: 0.3 })
  }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const { x, y } = this.c, r = this.bowl
    circle(ctx, x, y + 9, r + 4)
    ctx.fillStyle = 'rgba(36,33,59,0.4)'
    ctx.fill()
    for (const [k, fill] of [[4, C.ink], [0, '#C98A4B'], [-13, '#8A5A33'], [-17, '#E8B878']]) {
      circle(ctx, x, y, r + k)
      ctx.fillStyle = fill
      ctx.fill()
    }
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r - 17)
    g.addColorStop(0, 'rgba(120,66,20,0.34)')
    g.addColorStop(0.7, 'rgba(120,66,20,0.08)')
    g.addColorStop(1, 'rgba(255,240,200,0.25)')
    ctx.fillStyle = g
    ctx.fill()
    for (let i = 1; i < 6; i++) {
      circle(ctx, x, y, ((r - 17) * i) / 6)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(120,66,20,0.18)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const a = pl ? -Math.PI / 2 : Math.PI / 2
      ctx.beginPath()
      ctx.arc(x, y, r - 6.5, a - 0.9, a + 0.9)
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
    }
  }

  top3(pl) {
    const g = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(), color = PLAYER_COLOR[pl], light = pl ? '#FFB8C0' : '#A9CDFF'
    const put = (geo, c, y, grow = [1.08, 1.08, 1.08]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.y = y
      m.castShadow = true
      spin.add(m)
      return m
    }
    put(new THREE.CylinderGeometry(R, R * 0.3, 18, 30), color, 14)
    put(new THREE.CylinderGeometry(R * 0.95, R, 6, 30), light, 25)
    put(new THREE.CylinderGeometry(R * 0.62, R * 0.8, 8, 26), color, 32)
    put(new THREE.CylinderGeometry(5.5, 5.5, 18, 14), '#FFC93D', 44, [1.25, 1.06, 1.25])
    put(new THREE.SphereGeometry(7.5, 16, 12), '#FFC93D', 54)
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(7, 1.5, 12), new THREE.MeshBasicMaterial({ color: i % 2 ? '#FFFDF7' : '#FFE14D' }))
      m.position.set(Math.cos(i * 1.047) * R * 0.86, 28.5, Math.sin(i * 1.047) * R * 0.86)
      m.rotation.y = -i * 1.047
      spin.add(m)
    }
    tilt.add(spin)
    g.add(tilt)
    Object.assign(g, { tilt, spin })
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.tops3 = PLAYERS.map(pl => v.add(this.top3(pl)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    PLAYERS.forEach(pl => {
      const p = this.p[pl], m = this.tops3[pl], weak = Math.max(0, 1 - p.spin / 45), fall = p.down ? Math.min(1, (t - p.down) / 0.5) : 0
      m.spin.rotation.y = p.a
      const lean = this.state === 'wind' || this.state === 'wait' ? 0 : weak * 0.35 + fall * 1.1
      m.tilt.rotation.set(Math.cos(t * 9 + pl) * lean, 0, Math.sin(t * 9 + pl) * lean)
      if (fall >= 1) m.tilt.rotation.set(1.35, 0, 0.3)
      const away = p.out ? Math.min(1, (t - p.out) / 0.8) : 0
      m.scale.setScalar(1 - away * 0.4)
      v.at(m, p, p.high + Math.sin(away * Math.PI) * 130)
      // Whirling air round a strong spin.
      if (p.spin > 10 && !p.down && !p.out) for (let i = 0; i < 2; i++) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, R + 7 + i * 6, p.a * 0.3 + i * 2, p.a * 0.3 + i * 2 + 1.4)
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.7, p.spin / 120)})`
        ctx.stroke()
      }
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], w = this.W * 0.56, q = this.sp(this.W / 2, 30, pl)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -w / 2, -11, w, 22, '#3B3566', { stroke: C.ink, line: 4, r: 11 })
      const k = Math.max(0, Math.min(1, p.spin / 100))
      if (k > 0.04) box(ctx, -w / 2 + 3, -8, (w - 6) * k, 16, k > 0.5 ? '#6CCB86' : k > 0.25 ? C.yellow : C.red, { r: 8 })
      label(ctx, 'Spin', 0, 0, 14)
      ctx.restore()
      if (this.state === 'wind') {
        const l = this.sp(this.W / 2, 92, pl), left = Math.max(0, WIND - (t - this.t0))
        label(ctx, `Rub! ${left.toFixed(1)}`, l.x, l.y, 30 + Math.sin(t * 14) * 2, { angle: this.angle(pl), fill: C.yellow })
      }
    }
    this.drawScore(ctx, this.score, 68, 22, this.W - 44)
  }

  touchDown(id, x, y, pl, t) { this.p[pl].stick ??= { id, ox: x, oy: y, x, y, t: this.time, trail: [] } }

  touchMove(id, x, y, pl) {
    const p = this.p[pl], s = p.stick
    if (s?.id !== id) return
    if (this.state === 'wind') {
      p.rub += Math.min(70, Math.hypot(x - s.x, y - s.y))
      p.spin = 40 + 60 * Math.min(1, p.rub / RUB)
    }
    s.x = x
    s.y = y
    s.trail.push({ x, y, t: this.time })
    if (s.trail.length > 12) s.trail.shift()
  }

  touchUp(id, x, y, pl) {
    const p = this.p[pl], s = p.stick
    if (s?.id !== id) return
    p.stick = null
    const from = s.trail.find(q => this.time - q.t < 0.14)
    if (this.state !== 'fight' || p.down || p.out || !from || this.time - p.rammed < 0.8) return
    const dx = x - from.x, dy = y - from.y, d = Math.hypot(dx, dy)
    if (d < 26) return
    // Ramming costs some spin.
    p.vx += (dx / d) * RAM
    p.vy += (dy / d) * RAM
    p.spin -= 4
    p.rammed = this.time
    this.puff(p.x, p.y, '#FFF6E4', 10, 5)
    sfx('shoot')
    buzz(12)
  }

  tick(dt) {
    const t = this.time
    for (const p of this.p) p.a += dt * (p.down ? 0 : Math.max(0, p.spin) * 0.32 + (this.state === 'wait' ? 2 : 0))
    if (this.state === 'wind') {
      for (const p of this.p) p.spin = Math.max(p.spin, 40)
      if (t - this.t0 > WIND) {
        this.state = 'drop'
        this.t0 = t
        this.p.forEach(p => (p.stick = null))
        sfx('shoot')
      }
      return
    }
    if (this.state === 'drop') {
      const k = Math.min(1, (t - this.t0) / 0.35)
      for (const p of this.p) p.high = 60 * (1 - k * k)
      if (k >= 1) {
        this.state = 'fight'
        this.t0 = t
        this.shake(5)
        sfx('hit')
        this.p.forEach((p, pl) => {
          // They start circling the bowl the same way round.
          const dx = p.x - this.c.x, dy = p.y - this.c.y, d = Math.hypot(dx, dy)
          p.vx = (-dy / d) * 190
          p.vy = (dx / d) * 190
          this.puff(p.x, p.y, '#FFF6E4', 10, 6)
        })
      }
      return
    }
    if (this.state !== 'fight') return
    const steps = 3, h = dt / steps
    for (let i = 0; i < steps; i++) this.move(h)
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      // It tires faster and faster, so no round drags on.
      p.spin -= dt * (3 + 0.25 * (t - this.t0))
      if (p.spin <= 0 && !p.down && !p.out) p.down = t
    }
    const lost = PLAYERS.filter(pl => this.p[pl].down || this.p[pl].out)
    if (lost.length) this.round(lost)
  }

  move(h) {
    for (const p of this.p) {
      const dx = p.x - this.c.x, dy = p.y - this.c.y, s = p.stick
      // The bowl always pulls to the middle.
      let ax = -dx * 3.4, ay = -dy * 3.4
      if (s) {
        const sx = s.x - s.ox, sy = s.y - s.oy, d = Math.hypot(sx, sy)
        if (d > 8) {
          const k = (Math.min(STICK, d) / STICK) * PUSH / d
          ax += sx * k
          ay += sy * k
        }
      }
      const drag = Math.exp(-0.9 * h)
      p.vx = (p.vx + ax * h) * drag
      p.vy = (p.vy + ay * h) * drag
      p.x += p.vx * h
      p.y += p.vy * h
      const nx = p.x - this.c.x, ny = p.y - this.c.y, d = Math.hypot(nx, ny), edge = this.bowl - 15 - R
      if (d > edge) {
        const ux = nx / d, uy = ny / d, v = p.vx * ux + p.vy * uy
        if (v > OUT) {
          p.out = this.time
          sfx('shoot')
          this.confetti(p.x, p.y, [C.white, C.yellow], 18)
          continue
        }
        p.x = this.c.x + ux * edge
        p.y = this.c.y + uy * edge
        if (v > 0) {
          p.vx -= 1.65 * v * ux
          p.vy -= 1.65 * v * uy
          if (v > 90) {
            this.spark(p.x + ux * R, p.y + uy * R, Math.min(1, v / 400), C.white)
            sfx('tick')
          }
        }
      }
    }
    const [a, b] = this.p, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
    if (d >= R * 2 - 2 || a.out || b.out) return
    const ux = dx / d, uy = dy / d, va = a.vx * ux + a.vy * uy, vb = -(b.vx * ux + b.vy * uy), rel = va + vb, gap = (R * 2 - 2 - d) / 2
    a.x -= ux * gap
    a.y -= uy * gap
    b.x += ux * gap
    b.y += uy * gap
    if (rel <= 0) return
    // They swap speed and kick each other away; whoever came faster hurts more, and the stronger spin kicks harder.
    const kick = 110, ka = kick * (0.6 + Math.max(0, b.spin) / 120), kb = kick * (0.6 + Math.max(0, a.spin) / 120)
    a.vx -= ux * (rel + ka)
    a.vy -= uy * (rel + ka)
    b.vx += ux * (rel + kb)
    b.vy += uy * (rel + kb)
    a.spin -= 2 + Math.max(0, vb) * 0.02
    b.spin -= 2 + Math.max(0, va) * 0.02
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2
    this.spark(x, y, Math.min(1.4, 0.5 + rel / 300), C.yellow)
    this.shake(2 + rel / 120)
    sfx('hit')
    buzz(14)
  }

  round(lost) {
    this.state = 'over'
    for (const pl of lost) {
      const p = this.p[pl]
      this.puff(p.x, p.y, '#FFF6E4', 14, 8)
      this.pop(p.out ? 'Out!' : 'Toppled!', { players: [pl], size: 38, color: C.red })
    }
    sfx('boom')
    buzz(40)
    if (lost.length === 1) {
      const w = other(lost[0]), p = this.p[w]
      this.score[w]++
      this.confetti(p.x, p.y, [PLAYER_COLOR[w], C.yellow, C.white], 34)
      this.pop('Still spinning!', { players: [w], size: 34, color: C.yellow })
      if (this.score[w] >= WIN) return this.after(0.7, () => this.finish(w))
    }
    this.after(1.9, () => {
      this.fresh()
      this.wind()
    })
  }
}
