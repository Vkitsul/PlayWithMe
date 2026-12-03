// Sheepdogs: nine sheep in one meadow. Steer your dog behind them and drive them into your own pen.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, toon, outline } from '../three-kit.js'
import { speed, clampSpeed } from '../physics.js'
import { Sticks } from '../stick.js'

const SHEEP = 9, DURATION = 75, DOG_V = 225, SHEEP_V = 125, FEAR = 104, PEN_H = 74
/** Collision groups: sheep, dogs, fences, and the gates that only stop dogs and penned sheep. */
const CAT = { sheep: 1, dog: 2, fence: 4, gate: [8, 16] }

export class Sheepdogs extends Scene {
  get hint() { return 'Drag to run your dog · drive the sheep into your pen' }

  build() {
    const f = this.field
    this.sticks = new Sticks()
    this.timeLeft = DURATION
    this.penX = [this.W * 0.27, this.W * 0.73]
    this.score = [0, 0]
    const [a, b] = this.penX
    for (const [x1, y1, x2, y2] of [[f.x, f.y, f.x + f.w, f.y], [f.x, f.y + f.h, f.x + f.w, f.y + f.h], [f.x, f.y, f.x, f.y + f.h], [f.x + f.w, f.y, f.x + f.w, f.y + f.h]]) this.world.seg(x1, y1, x2, y2, CAT.fence)
    for (const pl of PLAYERS) {
      this.wall(a, 0, a, PEN_H, pl, CAT.fence)
      this.wall(b, 0, b, PEN_H, pl, CAT.fence)
      this.wall(a, PEN_H, b, PEN_H, pl, CAT.gate[pl])
    }
    this.dogs = PLAYERS.map(pl => Object.assign(this.world.body({ ...this.sp(this.W / 2, PEN_H + 60, pl), r: 17, m: 2, e: 0.2, damping: 6, cat: CAT.dog, mask: CAT.sheep | CAT.dog | CAT.fence | CAT.gate[0] | CAT.gate[1] }), { pl, heading: pl ? Math.PI / 2 : -Math.PI / 2 }))
    this.sheep = Array.from({ length: SHEEP }, (_, i) => {
      // A ring around the middle one, the same seen from both ends.
      const t = (i / (SHEEP - 1)) * Math.PI * 2, r = i === SHEEP - 1 ? 0 : 1
      return Object.assign(this.world.body({ x: this.w / 2 + Math.cos(t) * r * this.W * 0.3, y: this.midY + Math.sin(t) * r * this.H * 0.28, r: 14, m: 1, e: 0.2, damping: 2.6, cat: CAT.sheep, mask: CAT.sheep | CAT.dog | CAT.fence }), { pen: null, turn: Math.random() * 7, heading: t, hop: i })
    })
    this.locked = true
  }

  begin() { this.locked = false }

  drawStatic(ctx) {
    ctx.fillStyle = '#6FBF5E'
    ctx.fillRect(0, 0, this.w, this.h)
    const f = this.field
    for (let i = 0; i < 9; i++) {
      ctx.beginPath()
      ctx.ellipse((i * 137) % this.w, (i * 211) % this.h, 70 + (i % 3) * 26, 44 + (i % 4) * 12, i, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(40,110,50,0.1)'
      ctx.fill()
    }
    for (let i = 0; i < 90; i++) {
      const x = (i * 83) % this.w, y = (i * 149) % this.h
      ctx.strokeStyle = 'rgba(36,90,40,0.35)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x - 3, y - 5)
      ctx.lineTo(x, y)
      ctx.lineTo(x + 3, y - 5)
      ctx.stroke()
      if (i % 6) continue
      for (let k = 0; k < 5; k++) {
        circle(ctx, x + 12 + Math.cos(k * 1.257) * 3.4, y + Math.sin(k * 1.257) * 3.4, 2.4)
        ctx.fillStyle = i % 12 ? '#FFFFFF' : '#FFD0E0'
        ctx.fill()
      }
      circle(ctx, x + 12, y, 2.2)
      ctx.fillStyle = C.yellow
      ctx.fill()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const [a, b] = this.penX
      box(ctx, a, -40, b - a, PEN_H + 40, ['#A9CBFF', '#FFB3BB'][pl])
      for (let x = a + 12; x < b - 6; x += 22) box(ctx, x, 12 + ((x * 7) % 40), 10, 3, 'rgba(120,80,20,0.35)', { r: 1.5 })
    })
    box(ctx, f.x - 4, f.y - 4, f.w + 8, f.h + 8, null, { stroke: C.ink, line: 4, r: 8 })
  }

  sheep3() {
    const g = new THREE.Group(), body = new THREE.Group()
    const part = (r, x, y, z, color, grow = 1.12) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), toon(color)), [grow, grow, grow])
      m.position.set(x, y, z)
      m.castShadow = true
      body.add(m)
      return m
    }
    // Wool in puffs; the sheep looks along +x.
    for (const [x, z, r, y] of [[0, 0, 11, 13], [-7, 6, 7.5, 11], [-7, -6, 7.5, 11], [5, 7, 7, 11], [5, -7, 7, 11], [-11, 0, 7, 12]]) part(r, x, y, z, '#FFFDF7')
    part(6.5, 13, 14, 0, '#4A4458').scale.set(1.15, 0.9, 0.9)
    for (const k of [-1, 1]) {
      part(3, 11, 15, k * 7, '#4A4458').scale.set(0.8, 0.6, 1.3)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
      const dot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(15, 18, k * 3)
      dot.position.set(16, 19.4, k * 3)
      body.add(eye, dot)
    }
    g.add(body)
    g.body = body
    return g
  }

  dog3(pl) {
    const g = new THREE.Group(), body = new THREE.Group(), brown = '#C98A4B', dark = '#7A4B2A'
    const part = (geo, color, x, y, z, grow = 1.12) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), [grow, grow, grow])
      m.position.set(x, y, z)
      m.castShadow = true
      body.add(m)
      return m
    }
    const sphere = r => new THREE.SphereGeometry(r, 16, 12)
    part(sphere(12), brown, -5, 13, 0).scale.set(1.3, 0.9, 0.95)
    const collar = part(new THREE.TorusGeometry(9, 3.4, 8, 20), PLAYER_COLOR[pl], 7, 15, 0)
    collar.rotation.y = Math.PI / 2
    part(sphere(10.5), brown, 13, 18, 0)
    part(sphere(5.5), '#FFF3DE', 21, 16, 0)
    part(sphere(2.6), C.ink, 26, 17.5, 0)
    for (const k of [-1, 1]) {
      part(sphere(5), dark, 9, 21, k * 9.5).scale.set(1.2, 0.6, 0.8)
      const eye = new THREE.Mesh(sphere(3), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
      const dot = new THREE.Mesh(sphere(1.7), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(16, 25.5, k * 4.2)
      dot.position.set(17.2, 27.6, k * 4.2)
      body.add(eye, dot)
    }
    const tail = part(new THREE.CapsuleGeometry(2.6, 10, 4, 10), dark, -22, 17, 0, 1.3)
    tail.rotation.z = Math.PI / 2.6
    g.add(body)
    Object.assign(g, { body, tail })
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.sheep3s = this.sheep.map(() => v.add(this.sheep3()))
    this.dogs3 = PLAYERS.map(pl => v.add(this.dog3(pl)))
    for (const pl of PLAYERS) {
      const [a, b] = this.penX
      for (const x of [a, b]) {
        v.wall('#B97A4A', this.sp(x, -6, pl), this.sp(x, PEN_H - 6, pl), 5, 12)
        for (const y of [2, PEN_H / 2, PEN_H]) {
          const post = outline(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 24, 12), toon(PLAYER_COLOR[pl])), [1.2, 1.08, 1.2])
          post.castShadow = true
          v.add(v.at(post, this.sp(x, y, pl), 12))
        }
      }
    }
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    const face = (m, b, rate) => {
      if (speed(b) > 14) {
        const d = Math.atan2(Math.sin(Math.atan2(b.vy, b.vx) - b.heading), Math.cos(Math.atan2(b.vy, b.vx) - b.heading))
        b.heading += d * 0.2
      }
      m.rotation.y = -b.heading
      m.body.position.y = Math.abs(Math.sin(t * rate + (b.hop ?? 0))) * Math.min(7, speed(b) * 0.06)
      m.body.rotation.z = Math.sin(t * rate * 2) * Math.min(0.1, speed(b) * 0.0008)
    }
    this.sheep.forEach((s, i) => {
      v.at(this.sheep3s[i], s)
      face(this.sheep3s[i], s, 10)
    })
    this.dogs.forEach((d, i) => {
      v.at(this.dogs3[i], d)
      face(this.dogs3[i], d, 13)
      this.dogs3[i].tail.rotation.x = Math.sin(t * 14) * 0.7
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      // Woof!
      const d = this.dogs[pl]
      if (d.bark > t) label(ctx, 'Woof!', d.x, d.y + (pl ? 34 : -34), 18, { angle: this.angle(pl), fill: C.yellow })
      const p = this.sp(this.W / 2, 22, pl), q = this.sp(this.W * 0.13, 22, pl)
      label(ctx, `${this.score[pl]} : ${this.score[other(pl)]}`, p.x, p.y, 32, { angle: this.angle(pl) })
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), q.x, q.y, 26, { angle: this.angle(pl), fill: this.timeLeft < 10 ? C.yellow : C.white })
    }
    this.sticks.draw(ctx)
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    if (this.locked) return
    this.timeLeft -= dt
    const f = this.field
    for (const d of this.dogs) {
      const s = this.sticks.vec(d.pl)
      d.vx += s.x * DOG_V * 8 * dt
      d.vy += s.y * DOG_V * 8 * dt
      clampSpeed(d, DOG_V)
    }
    for (const s of this.sheep) {
      let ax = 0, ay = 0
      if (s.pen === null) {
        for (const d of this.dogs) {
          const dx = s.x - d.x, dy = s.y - d.y, l = Math.hypot(dx, dy) || 1
          if (l > FEAR) continue
          const k = (1 - l / FEAR) * 1500
          ax += (dx / l) * k
          ay += (dy / l) * k
          if (l < FEAR * 0.55 && (d.bark ?? 0) < this.time - 1.6) d.bark = this.time + 0.5
        }
        // Keep off the fences a little, so nobody gets stuck in a corner.
        const away = (d, dir) => (d < 34 ? dir * (34 - d) * 22 : 0)
        ax += away(s.x - f.x, 1) + away(f.x + f.w - s.x, -1)
        const inPen = x => x > this.penX[0] && x < this.penX[1]
        if (!inPen(s.x - f.x)) ay += away(s.y - f.y - 8, 1) + away(f.y + f.h - 8 - s.y, -1)
      }
      s.turn += (Math.random() - 0.5) * dt * 7
      ax += Math.cos(s.turn) * 46
      ay += Math.sin(s.turn) * 46
      s.vx += ax * dt
      s.vy += ay * dt
      clampSpeed(s, s.pen === null ? SHEEP_V : 40)
      if (s.pen !== null) continue
      for (const pl of PLAYERS) {
        const l = this.lp(s.x, s.y, pl)
        if (l.y < PEN_H - 20 && l.x > this.penX[0] && l.x < this.penX[1]) this.caught(s, pl)
      }
      if (this.over) return
    }
    if (this.timeLeft <= 0) this.finish(leader(this.score))
  }

  caught(s, pl) {
    s.pen = pl
    s.mask |= CAT.gate[pl]
    this.score[pl]++
    this.confetti(s.x, s.y, [PLAYER_COLOR[pl], C.white, C.yellow], 20)
    this.pop('Baa!', { players: [pl], at: { x: this.W / 2, y: PEN_H + 50 }, size: 34, color: C.white, hold: 0.3 })
    sfx('cheer')
    buzz(30)
    if (this.score[pl] > SHEEP / 2) this.finish(pl)
  }
}
