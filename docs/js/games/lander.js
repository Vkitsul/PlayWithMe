// Moon Landing: hold left or right to fire that rocket, both to climb. Touch down softly on the pad. The same pads for
// both; first to land on 5.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, toon, ball, Pieces } from '../three-kit.js'

const WIN = 5, G = 62, PUSH = 150, SIDE = 105, R = 17, PAD = 33, SOFT = 78, WAIT = 1.1

export class MoonLanding extends Scene {
  get hint() { return 'Hold left or right to fire · both to climb · land softly' }

  build() {
    this.score = [0, 0]
    // The same course for both: pads that shrink and hills that grow.
    this.course = Array.from({ length: WIN }, (_, n) => {
      const pad = { x: this.W * (n ? 0.2 + Math.random() * 0.6 : 0.5), half: PAD - n * 2.2 }
      const pts = []
      for (let i = 0; i <= 12; i++) pts.push({ x: (i / 12) * this.W, y: 46 + Math.random() * (24 + n * 13) })
      pad.y = 40 + Math.random() * (14 + n * 8)
      const keep = pts.filter(p => Math.abs(p.x - pad.x) > pad.half + 12)
      return { pad, pts: [...keep, { x: pad.x - pad.half - 5, y: pad.y }, { x: pad.x + pad.half + 5, y: pad.y }].sort((a, b) => a.x - b.x) }
    })
    this.p = PLAYERS.map(() => this.fresh(0))
    this.running = false
  }

  fresh(n) { return { n, x: this.W * 0.5, y: this.H - 44, vx: 0, vy: 0, fingers: new Map(), state: 'fly', t0: this.time, left: 0, right: 0, tilt: 0 } }

  begin() { this.running = true }

  /** Height of the ground at local `x`. */
  land(pl, x) {
    const pts = this.course[this.p[pl].n].pts
    for (let i = 1; i < pts.length; i++) if (x <= pts[i].x) {
      const a = pts[i - 1], b = pts[i]
      return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1)
    }
    return pts[pts.length - 1].y
  }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    // Home, far away.
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const x = this.W * 0.8, y = this.H * 0.66, r = 30
      circle(ctx, x, y, r + 9)
      ctx.fillStyle = 'rgba(140,200,255,0.14)'
      ctx.fill()
      circle(ctx, x, y, r)
      ctx.fillStyle = '#58B4F0'
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = '#6CCB86'
      for (const [dx, dy, rx, ry] of [[-14, -10, 17, 10], [14, 4, 12, 16], [-8, 20, 14, 8]]) {
        ctx.beginPath()
        ctx.ellipse(x + dx, y + dy, rx, ry, 0.4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      circle(ctx, x, y, r)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
    box(ctx, -10, this.midY - 3, this.w + 20, 6, 'rgba(255,255,255,0.4)')
  }

  ship3(pl) {
    const g = new THREE.Group(), inner = new THREE.Group(), color = PLAYER_COLOR[pl]
    const part = (geo, c, x, y, z, grow = [1.12, 1.12, 1.12]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      inner.add(m)
      return m
    }
    const body = part(new THREE.SphereGeometry(R * 0.82, 22, 16), '#FFFDF7', 0, 14, -2)
    body.scale.set(1, 0.9, 1.3)
    part(new THREE.SphereGeometry(R * 0.55, 18, 14), color, 0, 17, -14).scale.set(1, 0.8, 1.1)
    const glass = part(new THREE.SphereGeometry(R * 0.4, 18, 12), '#8FD8FF', 0, 25, -1)
    glass.scale.y = 0.5
    for (const k of [-1, 1]) {
      part(new THREE.SphereGeometry(6, 14, 10), color, k * 15, 12, 7, [1.2, 1.2, 1.2]).scale.set(1, 0.9, 1.4)
      const leg = part(new THREE.CylinderGeometry(2, 2, 16, 8), '#C9D2E0', k * 14, 7, 17, [1.6, 1, 1.6])
      leg.rotation.set(Math.PI / 2, 0, -k * 0.5)
      part(new THREE.SphereGeometry(4, 10, 8), '#FFC93D', k * 19, 6, 23, [1.3, 1.3, 1.3])
      const eye = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * 3.2, 28, -1)
      inner.add(eye)
    }
    g.flames = [-1, 1].map(k => {
      const f = new THREE.Group()
      for (const [r, c, len] of [[6.5, '#FF8F3A', 24], [3.6, '#FFE08A', 15]]) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 12), new THREE.MeshBasicMaterial({ color: c }))
        m.rotation.x = Math.PI / 2
        m.position.set(0, r === 6.5 ? 8 : 12, len / 2)
        f.add(m)
      }
      f.position.set(k * 15, 2, 15)
      inner.add(f)
      return f
    })
    g.add(inner)
    g.inner = inner
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.ships3 = PLAYERS.map(pl => v.add(this.ship3(pl)))
    this.bits3 = new Pieces(v, () => ball('#FFC93D', 5))
    return v
  }

  drawLand(ctx, pl) {
    const n = this.p[pl].n, { pts, pad } = this.course[n], t = this.time
    const at = (x, y) => this.sp(x, y, pl)
    const trace = dy => {
      ctx.beginPath()
      let p = at(-30, -80)
      ctx.moveTo(p.x, p.y)
      p = at(-30, pts[0].y + dy)
      ctx.lineTo(p.x, p.y)
      for (const q of pts) {
        p = at(q.x, q.y + dy)
        ctx.lineTo(p.x, p.y)
      }
      p = at(this.W + 30, pts[pts.length - 1].y + dy)
      ctx.lineTo(p.x, p.y)
      p = at(this.W + 30, -80)
      ctx.lineTo(p.x, p.y)
      ctx.closePath()
    }
    ctx.lineJoin = 'round'
    trace(0)
    ctx.fillStyle = '#C6B8E8'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.save()
    ctx.clip()
    trace(-12)
    ctx.fillStyle = '#A794D6'
    ctx.fill()
    for (let i = 0; i < 9; i++) {
      const x = ((i * 67 + n * 31) % 100) / 100 * this.W, q = at(x, Math.max(0, this.land(pl, x) - 26 - (i % 3) * 9))
      ctx.beginPath()
      ctx.ellipse(q.x, q.y, 9 + (i % 3) * 4, 4 + (i % 3) * 1.5, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(70,50,120,0.3)'
      ctx.fill()
    }
    ctx.restore()
    const q = at(pad.x, pad.y)
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    box(ctx, -pad.half, -5, pad.half * 2, 11, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 5 })
    for (let i = 0; i < 4; i++) box(ctx, -pad.half + 5 + i * (pad.half * 2 - 10) / 4, -2.5, (pad.half * 2 - 10) / 8, 5, '#FFFDF7')
    for (const k of [-1, 1]) {
      circle(ctx, k * (pad.half + 1), -8, 5)
      ctx.fillStyle = Math.floor(t * 3) % 2 ? '#FFE08A' : '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
    }
    label(ctx, '▼', 0, -24 - Math.abs(Math.sin(t * 4)) * 6, 18, { fill: C.yellow })
    ctx.restore()
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) this.drawLand(ctx, pl)
    this.bits3.begin()
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.ships3[pl], k = t - p.t0
      v.at(m, this.sp(p.x, p.y, pl), p.state === 'down' ? Math.abs(Math.sin(k * 9)) * 8 : 0)
      m.visible = p.state !== 'boom'
      m.inner.rotation.y = -p.tilt
      const side = [p.left, p.right]
      m.flames.forEach((f, i) => {
        f.visible = side[i] > 0.1 && p.state === 'fly'
        f.scale.setScalar(side[i] * (0.85 + Math.sin(t * 50 + i) * 0.2))
      })
      if (p.state === 'boom') for (let i = 0; i < 7; i++) this.bits3.put('bit', this.sp(p.x + Math.cos(i * 0.9) * k * 60, p.y + Math.sin(i * 0.9) * k * 60, pl), 10, Math.max(0.01, 1 - k))
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      // Pads done, and how hard the landing would be.
      for (let i = 0; i < WIN; i++) {
        const q = this.sp(this.W / 2 + (i - 2) * 24, this.H - 18, pl), on = i < this.score[pl]
        circle(ctx, q.x, q.y, 9)
        ctx.fillStyle = on ? C.yellow : 'rgba(255,255,255,0.2)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (on) label(ctx, '★', q.x, q.y, 12, { angle: this.angle(pl), outline: null })
      }
      if (p.state === 'fly' && p.y < this.H * 0.62 && -p.vy > SOFT * 0.75) {
        const q = this.sp(Math.max(44, Math.min(this.W - 44, p.x + 52 * (p.x > this.W * 0.7 ? -1 : 1))), p.y + 10, pl)
        label(ctx, 'Fast!', q.x, q.y, 18, { angle: this.angle(pl), fill: -p.vy > SOFT ? '#FF6B7E' : C.yellow })
      }
      for (const k of [-1, 1]) {
        const q = this.sp(this.W / 2 + k * (this.W / 2 - 36), 22, pl), on = (k < 0 ? p.left : p.right) > 0.1
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -32, -18, 64, 36, on ? '#FFE08A' : 'rgba(255,255,255,0.5)', { stroke: C.ink, line: 4, r: 16 })
        label(ctx, k < 0 ? '◀' : '▶', 0, 1, 18, { fill: on ? C.white : PLAYER_COLOR[pl] })
        ctx.restore()
      }
    }
  }

  touchDown(id, x, y, pl) { this.p[pl].fingers.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchMove(id, x, y, pl) { this.touchDown(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.p[pl].fingers.delete(id) }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], on = [...p.fingers.values()]
      if (p.state !== 'fly') {
        if (t - p.t0 > WAIT) {
          const fingers = p.fingers
          this.p[pl] = { ...this.fresh(Math.min(WIN - 1, this.score[pl])), fingers }
        }
        continue
      }
      const l = on.includes(-1) ? 1 : 0, r = on.includes(1) ? 1 : 0
      p.left += (l - p.left) * Math.min(1, dt * 18)
      p.right += (r - p.right) * Math.min(1, dt * 18)
      // Each rocket lifts and pushes to its own side, as the arrows say.
      p.vx += (r - l) * SIDE * dt - p.vx * 0.25 * dt
      p.vy += ((l + r) * PUSH * 0.5 * (l + r === 1 ? 0.9 : 1) - G) * dt
      p.vy = Math.max(-190, Math.min(130, p.vy))
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.tilt += ((r - l) * 0.35 + p.vx * 0.002 - p.tilt) * Math.min(1, dt * 8)
      if (p.x < R || p.x > this.W - R) {
        p.x = Math.max(R, Math.min(this.W - R, p.x))
        p.vx *= -0.4
      }
      if (p.y > this.H - 30) {
        p.y = this.H - 30
        p.vy = Math.min(0, p.vy)
      }
      const foot = p.y - R - 4, { pad } = this.course[p.n]
      if (foot <= pad.y + 3 && Math.abs(p.x - pad.x) < pad.half + 5 && p.vy <= 0) {
        if (-p.vy < SOFT && Math.abs(p.vx) < 62) {
          this.touchdown(pl, pad)
          continue
        }
        this.crash(pl)
      } else if ([-11, 0, 11].some(d => foot < this.land(pl, p.x + d) - 2)) this.crash(pl)
    }
    const s = this.score
    if (s[0] >= WIN || s[1] >= WIN) this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
  }

  touchdown(pl, pad) {
    const p = this.p[pl], q = this.sp(pad.x, pad.y, pl)
    p.state = 'down'
    p.t0 = this.time
    p.y = pad.y + R + 4
    p.tilt = p.left = p.right = 0
    this.puff(q.x, q.y, '#E4DBF7', 12, 8)
    this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 22)
    this.pop(-p.vy < SOFT * 0.45 ? 'Perfect!' : 'Landed!', { players: [pl], size: 40, color: C.yellow, hold: 0.3 })
    buzz(25)
    this.score[pl]++
  }

  crash(pl) {
    const p = this.p[pl], q = this.sp(p.x, p.y, pl)
    p.state = 'boom'
    p.t0 = this.time
    this.puff(q.x, q.y, '#FFB46B', 16, 10)
    this.spark(q.x, q.y, 1.2, C.yellow)
    this.pop('Crash!', { players: [pl], size: 40, color: C.red, hold: 0.3 })
    this.shake(6)
    sfx('boom')
    buzz(45)
  }
}
