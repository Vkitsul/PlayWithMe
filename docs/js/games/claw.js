// Claw Machine: one pit of toys in the middle for both. Tap once to stop the claw sideways, tap again to drop it as it
// moves out over the pit. Bears are worth 3, ducks 2, balls 1. Most points in 60 seconds.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { THREE, View3D, Pieces, ball, blob, outline, toon } from '../three-kit.js'

const TIME = 60, WORTH = { bear: 3, duck: 2, ball: 1 }, R = { bear: 21, duck: 17, ball: 14, bomb: 16 }, COUNT = 15, RAIL = 92, FIRM = 15

export class ClawMachine extends Scene {
  get hint() { return 'Tap to stop the claw · tap again to drop it' }

  build() {
    this.score = [0, 0]
    this.left = TIME
    this.pit = Math.min(150, this.H - RAIL - 40)
    this.toys = []
    // The pit starts out the same from both ends.
    for (let i = 0; i < COUNT; i++) this.drop(null, i)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, y: RAIL, dir: 1, state: 'side', t0: 0, toy: null, grip: 1 }))
    this.running = false
  }

  begin() { this.running = true }

  place(r) {
    for (let k = 0; k < 60; k++) {
      const x = 26 + Math.random() * (this.W - 52), y = this.H - this.pit + 24 + Math.random() * (this.pit * 2 - 48)
      if (this.toys.every(o => o.state !== 'pit' || Math.hypot(o.x - x, o.y - y) > o.r + r + 3)) return { x, y }
    }
    return { x: this.W / 2, y: this.H }
  }

  /** A new toy falls into the pit, at a point in Blue's coordinates. */
  drop(kind, i = 99) {
    kind ??= i < 99 ? ['bear', 'duck', 'ball', 'ball', 'duck', 'bomb'][i % 6] : ['bear', 'duck', 'duck', 'ball', 'ball', 'bomb'][Math.floor(Math.random() * 6)]
    this.toys.push({ kind, r: R[kind], ...this.place(R[kind]), state: 'pit', t0: i < 99 ? -9 : this.time, spin: (Math.random() - 0.5) * 1.2 })
  }

  /** From Blue's local coordinates to the screen. */
  at(o) { return this.sp(o.x, o.y, 0) }
  /** A local point of `pl` in Blue's local coordinates. */
  blue(x, y, pl) { return pl ? { x: this.W - x, y: this.H * 2 - y } : { x, y } }

  drawStatic(ctx) {
    this.ground(ctx, 'arcade')
    const f = this.field, y = this.midY - this.pit
    box(ctx, f.x - 6, y - 10, f.w + 12, this.pit * 2 + 28, 'rgba(10,10,30,0.35)', { r: 26 })
    box(ctx, f.x - 6, y - 14, f.w + 12, this.pit * 2 + 28, '#FF5A8A', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, f.x + 4, y - 4, f.w - 8, this.pit * 2 + 8, '#FFE9F1', { stroke: C.ink, line: 4, r: 18 })
    for (let i = 0; i < 70; i++) {
      circle(ctx, f.x + 18 + ((i * 83) % (f.w - 36)), y + 10 + ((i * 137) % (this.pit * 2 - 20)), 9 + (i % 3) * 3)
      ctx.fillStyle = ['rgba(255,150,190,0.28)', 'rgba(150,200,255,0.28)', 'rgba(255,220,120,0.3)'][i % 3]
      ctx.fill()
    }
    // Lights around the machine.
    for (let i = 0; i < 12; i++) for (const yy of [y - 9, y + this.pit * 2 + 9]) {
      circle(ctx, f.x + 20 + (i * (f.w - 40)) / 11, yy, 4)
      ctx.fillStyle = i % 2 ? '#FFF3B0' : '#FFFDF7'
      ctx.fill()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // The chute.
      circle(ctx, this.W / 2, 38, 30)
      ctx.fillStyle = '#24213B'
      ctx.fill()
      ctx.lineWidth = 7
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
    })
  }

  toy3(kind) {
    const g = new THREE.Group(), ink = new THREE.MeshBasicMaterial({ color: C.ink })
    const put = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), toon(c)), [1.11, 1.11, 1.11])
      m.position.set(x, y, z)
      m.scale.set(sx, sy, sz)
      m.castShadow = true
      g.add(m)
      return m
    }
    const eye = (x, y, z, r = 2.2) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), ink)
      m.position.set(x, y, z)
      g.add(m)
    }
    if (kind === 'bear') {
      put(15, '#B4773F', 0, 13, 8)
      put(13.5, '#C98A4B', 0, 20, -9)
      for (const k of [-1, 1]) {
        put(5.5, '#B4773F', k * 10, 22, -18)
        put(6.5, '#C98A4B', k * 15, 12, 3)
        put(6.5, '#C98A4B', k * 10, 10, 20)
        eye(k * 5, 32, -11)
      }
      put(5.5, '#F3D2A2', 0, 30, -5, 1.2, 0.7, 1)
      eye(0, 34, -6, 2)
      put(4, '#FF5A6B', 0, 27, 3, 1.5, 0.7, 0.8)
    } else if (kind === 'duck') {
      put(14, '#FFD23D', 0, 12, 4, 1, 0.9, 1.15)
      put(10, '#FFDD62', 0, 20, -10)
      put(5, '#FF8F3A', 0, 21, -20, 1.2, 0.6, 1)
      for (const k of [-1, 1]) {
        put(6, '#FFC020', k * 12, 13, 6, 0.6, 0.8, 1.3)
        eye(k * 4.5, 28, -12)
      }
    } else if (kind === 'bomb') {
      put(15, '#3B3F5C', 0, 15, 0)
      const cap = outline(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 6, 14), toon('#8A94B0')), [1.15, 1.1, 1.15])
      cap.position.set(0, 25, -9)
      g.add(cap)
      put(4, '#FF8F3A', 3, 29, -14)
      const x = new THREE.MeshBasicMaterial({ color: '#FFFDF7' })
      for (const a of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(13, 1, 3.4), x)
        m.rotation.y = a * Math.PI / 4
        m.position.set(0, 30, 3)
        g.add(m)
      }
    } else {
      const b = ball('#FFFFFF', 14, null)
      b.body.material = toon('#54C7E8')
      g.add(b)
      const star = put(5.5, '#FFC93D', 0, 26, 0, 1, 0.5, 1)
      star.castShadow = false
    }
    return g
  }

  claw3(pl) {
    const g = new THREE.Group()
    const put = (geo, c, x, y, z, grow = [1.12, 1.12, 1.12]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    put(new THREE.CylinderGeometry(13, 16, 12, 22), PLAYER_COLOR[pl], 0, 18, 0)
    put(new THREE.CylinderGeometry(6, 6, 10, 14), '#E6ECF6', 0, 28, 0)
    g.fingers = [0, 1, 2].map(i => {
      const hub = new THREE.Group(), a = (i * Math.PI * 2) / 3
      const bar = outline(new THREE.Mesh(new THREE.CapsuleGeometry(3.6, 20, 4, 10), toon('#E6ECF6')), [1.4, 1.1, 1.4])
      bar.position.set(17, 2, 0)
      bar.rotation.z = -0.5
      bar.castShadow = true
      const tip = outline(new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), toon(PLAYER_COLOR[pl])), [1.2, 1.2, 1.2])
      tip.position.set(22, -9, 0)
      hub.add(bar, tip)
      hub.position.y = 14
      const turn = new THREE.Group()
      turn.rotation.y = a
      turn.add(hub)
      g.add(turn)
      return hub
    })
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.toys3 = new Pieces(v, k => this.toy3(k))
    this.claws3 = PLAYERS.map(pl => v.add(this.claw3(pl)))
    this.rails3 = PLAYERS.map(pl => {
      const q = this.sp(this.W / 2, RAIL, pl), r = v.wall('#E6ECF6', { x: q.x - this.W / 2, y: q.y }, { x: q.x + this.W / 2, y: q.y }, 8, 8)
      r.position.y = 60
      return r
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.toys3.begin()
    for (const o of this.toys) {
      const fall = Math.min(1, (t - o.t0) / 0.4), q = this.at(o)
      const m = this.toys3.put(o.kind, q, o.lift ?? (1 - fall * fall) * 140, o.scale ?? 1)
      if (m) m.rotation.y = o.spin
    }
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.claws3[pl], q = this.sp(p.x, p.y, pl)
      v.at(m, q, p.low ?? 78)
      m.fingers.forEach(h => { h.rotation.z = (p.grab ?? 0) * -0.75 + 0.35 })
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], q = this.sp(p.x, p.y, pl), o = this.sp(p.x, RAIL, pl)
      // Where it would drop.
      if (p.state === 'side' || p.state === 'out') {
        seg(ctx, o.x, o.y, q.x, q.y, PLAYER_COLOR[pl] + '66', 6)
        circle(ctx, q.x, q.y, 15 + Math.sin(t * 9) * 2)
        ctx.lineWidth = 4
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.stroke()
        circle(ctx, q.x, q.y, 4)
        ctx.fillStyle = C.white
        ctx.fill()
      }
      if (p.state === 'stun') {
        const c = this.sp(this.W / 2, RAIL + 40, pl)
        label(ctx, 'Jammed!', c.x, c.y, 24, { angle: this.angle(pl), fill: C.yellow })
      }
      const tip = this.sp(this.W / 2, RAIL + 40, pl)
      label(ctx, p.state === 'side' ? 'Tap: stop' : p.state === 'out' ? 'Tap: drop' : '', tip.x, tip.y, 20, { angle: this.angle(pl), fill: C.yellow })
    }
    this.drawScore(ctx, this.score, 38, 22, this.W * 0.76)
    this.drawClock(ctx, this.left, TIME, this.W - 22, 78, 17)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (!this.running || this.over) return
    if (p.state === 'side') {
      p.state = 'out'
      p.dir = 1
      sfx('tick')
      buzz(8)
    } else if (p.state === 'out') {
      p.state = 'down'
      p.t0 = this.time
      sfx('tap')
      buzz(10)
    }
  }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    this.left -= dt
    for (const pl of PLAYERS) {
      const p = this.p[pl], far = this.H + this.pit - 22, near = this.H - this.pit + 16, k = t - p.t0
      if (p.state === 'side') {
        p.low = 78
        p.grab = 0
        p.x += p.dir * 165 * dt
        if (p.x > this.W - 26 || p.x < 26) {
          p.x = Math.max(26, Math.min(this.W - 26, p.x))
          p.dir *= -1
        }
      } else if (p.state === 'out') {
        p.y += p.dir * (p.y < near ? 330 : 150) * dt
        if (p.y > far) p.dir = -1
        if (p.y < near && p.dir < 0) p.dir = 1
      } else if (p.state === 'down') {
        p.low = 78 - Math.min(1, k / 0.3) * 66
        if (k > 0.3) {
          p.state = 'grip'
          p.t0 = t
          this.grip(pl)
        }
      } else if (p.state === 'grip') {
        p.grab = Math.min(1, k / 0.18)
        if (k > 0.2) p.low = 12 + Math.min(1, (k - 0.2) / 0.3) * 66
        if (p.toy) this.hold(p, pl)
        if (k > 0.5) {
          p.state = 'home'
          p.t0 = t
          p.from = { x: p.x, y: p.y }
        }
      } else if (p.state === 'home') {
        const d = Math.hypot(p.from.x - this.W / 2, p.from.y - 38), u = Math.min(1, k / (d / 360)), e = u * u * (3 - 2 * u)
        p.x = p.from.x + (this.W / 2 - p.from.x) * e
        p.y = p.from.y + (38 - p.from.y) * e
        if (p.toy) {
          this.hold(p, pl)
          // A bad grip lets go on the way.
          if (p.slip && u > p.slip) {
            Object.assign(p.toy, { state: 'pit', lift: undefined, t0: t - 0.22 })
            const b = p.toy
            b.y = Math.max(this.H - this.pit + 24, Math.min(this.H + this.pit - 24, b.y))
            p.toy = null
            this.pop('Slipped!', { players: [pl], size: 32, hold: 0.2 })
            sfx('tick')
          }
        }
        if (u >= 1) this.deliver(pl)
      } else if (p.state === 'stun' && k > 1.6) this.reset(p)
    }
    this.toys = this.toys.filter(o => o.state !== 'gone')
    if (this.left <= 0) {
      this.left = 0
      this.finish(leader(this.score))
    }
  }

  hold(p, pl) {
    Object.assign(p.toy, this.blue(p.x, p.y, pl))
    p.toy.lift = Math.max(0, p.low - 14)
  }

  grip(pl) {
    const p = this.p[pl], at = this.blue(p.x, p.y, pl)
    let best = null
    for (const o of this.toys) {
      const d = Math.hypot(o.x - at.x, o.y - at.y)
      if (o.state === 'pit' && d < o.r + 9 && (!best || d < best.d)) best = { o, d }
    }
    p.toy = null
    if (!best) return sfx('tick')
    best.o.state = 'held'
    p.toy = best.o
    // Off center, or heavy: it may slip.
    const firm = FIRM * (best.o.kind === 'bear' ? 0.75 : 1)
    p.slip = best.d > firm ? 0.12 + Math.random() * 0.3 : 0
    sfx('hit')
    buzz(14)
  }

  deliver(pl) {
    const p = this.p[pl], o = p.toy, c = this.sp(this.W / 2, 38, pl)
    if (!o) return this.reset(p)
    o.state = 'gone'
    this.after(1.2, () => { if (!this.over) this.drop() })
    if (o.kind === 'bomb') {
      this.puff(c.x, c.y, '#5A5675', 18, 9)
      this.shake(8)
      sfx('boom')
      buzz(40)
      p.state = 'stun'
      p.t0 = this.time
      p.toy = null
      return
    }
    const n = WORTH[o.kind]
    this.score[pl] += n
    this.confetti(c.x, c.y, [PLAYER_COLOR[pl], C.white, C.yellow], 8 + n * 8)
    this.pop(`+${n}`, { players: [pl], at: { x: this.W / 2, y: RAIL + 44 }, size: 42, color: C.yellow, hold: 0.3 })
    sfx('win')
    buzz(20)
    this.reset(p)
  }

  reset(p) { Object.assign(p, { state: 'side', y: RAIL, toy: null, slip: 0, dir: Math.random() < 0.5 ? 1 : -1 }) }
}
