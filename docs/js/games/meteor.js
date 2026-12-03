// Meteor Push: slide your rocket and hold to fire; every hit pushes a meteor away. One that reaches your planet costs
// a heart. Lose all five and it is over.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { THREE, View3D, Pieces, ball, outline, spots, toon } from '../three-kit.js'
import { clampSpeed } from '../physics.js'

const HEARTS = 5, DURATION = 90, SHIP_Y = 62, GROUND = 34, SHOT_V = 640, EVERY = 0.19, PUSH = 46, VMAX = 250, MAX_V = 700
/** When each meteor joins in. */
const JOIN = [0, 0.6, 14, 30]
const WALL = 1, ROCK = 2

export class MeteorPush extends Scene {
  get hint() { return 'Slide to steer, hold to fire · push the meteors away' }

  build() {
    const f = this.field
    this.hearts = [HEARTS, HEARTS]
    this.timeLeft = DURATION
    this.clock = 0
    this.ships = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, id: null, reload: 0, power: 0, fired: -9 }))
    this.shots = []
    this.world.seg(f.x, -200, f.x, this.h + 200, WALL)
    this.world.seg(f.x + f.w, -200, f.x + f.w, this.h + 200, WALL)
    this.rocks = JOIN.map((at, i) => {
      const r = [24, 24, 31, 19][i]
      return Object.assign(this.world.body({ x: this.w / 2, y: this.midY, r, m: (r / 24) ** 2, e: 0.9, damping: 0.12, cat: ROCK, mask: WALL | ROCK, on: false }), { wake: at, spin: 0, born: -9 })
    })
    this.star = null
    this.nextStar = 9
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, this.h)
    g.addColorStop(0, '#3A1F5C')
    g.addColorStop(0.5, '#1E1B4B')
    g.addColorStop(1, '#1B2F6B')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 130; i++) {
      ctx.globalAlpha = 0.25 + ((i * 37) % 60) / 100
      ctx.fillStyle = i % 9 ? '#FFFFFF' : '#FFE9A8'
      ctx.beginPath()
      ctx.arc((i * 151) % this.w, (i * 263) % this.h, 0.8 + (i % 4) * 0.45, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    for (const [x, y, r, fill] of [[0.16, 0.36, 70, '#6C4BD0'], [0.84, 0.64, 70, '#6C4BD0'], [0.8, 0.4, 46, '#2F8FD0'], [0.2, 0.6, 46, '#2F8FD0']]) {
      const c = ctx.createRadialGradient(x * this.w, y * this.h, 0, x * this.w, y * this.h, r * 1.6)
      c.addColorStop(0, fill + '55')
      c.addColorStop(1, fill + '00')
      ctx.fillStyle = c
      ctx.fillRect(0, 0, this.w, this.h)
    }
    // Both planets, curving away at the ends.
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (const [dr, fill] of [[4, C.ink], [0, ['#4E9BFF', '#FF7482'][pl]], [-12, PLAYER_COLOR[pl]]]) {
        ctx.beginPath()
        ctx.ellipse(this.W / 2, -this.field.y - 26, this.W * 0.75 + dr, this.field.y + 26 + GROUND + dr, 0, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
      for (const [x, y, r] of [[0.2, 2, 11], [0.36, 12, 6], [0.62, 10, 8], [0.8, 0, 12]]) {
        ctx.beginPath()
        ctx.ellipse(this.W * x, y, r * 1.3, r * 0.6, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.2)'
        ctx.fill()
      }
    })
  }

  ship3(pl) {
    const g = new THREE.Group(), color = PLAYER_COLOR[pl]
    const part = (geo, fill, x, y, z, grow = [1.14, 1.06, 1.14]) => {
      const m = outline(new THREE.Mesh(geo, toon(fill)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const body = part(new THREE.CapsuleGeometry(11, 20, 6, 18), '#FFFDF7', 0, 16, 0)
    body.rotation.x = Math.PI / 2
    const nose = part(new THREE.ConeGeometry(10.5, 18, 18), color, 0, 16, -25)
    nose.rotation.x = -Math.PI / 2
    for (const k of [-1, 1]) part(new THREE.BoxGeometry(12, 5, 15), color, k * 14, 12, 12, [1.2, 1.5, 1.2]).rotation.y = k * 0.5
    part(new THREE.SphereGeometry(6.5, 16, 12), '#8FD8FF', 0, 24, -6, [1.2, 1.2, 1.2])
    g.flame = new THREE.Mesh(new THREE.ConeGeometry(7, 22, 12), new THREE.MeshBasicMaterial({ color: '#FFC93D' }))
    g.flame.rotation.x = Math.PI / 2
    g.flame.position.set(0, 14, 32)
    g.add(g.flame)
    g.rotation.y = this.angle(pl)
    return g
  }

  rock3(r) {
    const g = ball('#FFFFFF', r, spots('#B8A6C9', '#8E7BA6', 9, 0.07))
    const white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), ink = new THREE.MeshBasicMaterial({ color: C.ink })
    g.eyes = [-1, 1].map(k => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 14, 10), white), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 8), ink)
      eye.scale.y = 0.45
      eye.position.set(k * r * 0.32, r * 1.95, 0)
      dot.position.y = r * 0.16
      eye.add(dot)
      g.add(eye)
      return dot
    })
    g.halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.3, 18, 12), new THREE.MeshBasicMaterial({ color: '#FF8F3A', transparent: true, opacity: 0.3, depthWrite: false }))
    g.halo.position.y = r * 0.6
    g.add(g.halo)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.ships3 = PLAYERS.map(pl => v.add(this.ship3(pl)))
    this.rocks3 = this.rocks.map(b => v.add(this.rock3(b.r)))
    this.shots3 = new Pieces(v, pl => {
      const m = outline(new THREE.Mesh(new THREE.CapsuleGeometry(3.6, 12, 4, 10), new THREE.MeshBasicMaterial({ color: ['#9AC6FF', '#FFA3AD'][pl] })), [1.45, 1.2, 1.45])
      m.rotation.x = Math.PI / 2
      const g = new THREE.Group()
      g.add(m)
      return g
    })
    this.star3 = v.add(ball(C.yellow, 13))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const s = this.ships[pl], m = this.ships3[pl], p = this.sp(s.x, SHIP_Y, pl), kick = Math.max(0, 1 - (t - s.fired) / 0.12)
      v.at(m, p, 2 + Math.sin(t * 3 + pl) * 1.5)
      m.position.z += (pl ? -1 : 1) * kick * 4
      m.rotation.z = (pl ? 1 : -1) * Math.max(-0.35, Math.min(0.35, (s.want - s.x) * 0.02))
      m.flame.scale.set(1, 0.8 + Math.abs(Math.sin(t * 30)) * 0.5, 1)
    }
    this.rocks.forEach((b, i) => {
      const m = this.rocks3[i], k = Math.min(1, (t - b.born) / 0.3), danger = Math.min(1, Math.max(0, (Math.abs(b.y - this.midY) / this.H - 0.45) * 2.5))
      m.visible = b.on
      if (!b.on) return
      v.at(m, b)
      m.scale.setScalar(Math.max(0.01, k))
      m.body.rotation.set(b.spin, b.spin * 0.7, 0)
      m.halo.material.opacity = 0.15 + danger * (0.4 + 0.2 * Math.sin(t * 18))
      const l = Math.hypot(b.vx, b.vy) || 1
      for (const d of m.eyes) d.position.set((b.vx / l) * b.r * 0.12, b.r * 0.16, (b.vy / l) * b.r * 0.12)
    })
    this.star3.visible = !!this.star
    if (this.star) v.at(this.star3, this.star, 8 + Math.sin(t * 6) * 5)
    this.shots3.begin()
    for (const s of this.shots) this.shots3.put(s.pl, s, 16).rotation.y = -Math.atan2(s.vx, -s.vy)
    v.draw(ctx)
    for (const pl of PLAYERS) for (let i = 0; i < HEARTS; i++) {
      const p = this.sp(this.W - 20 - i * 24, 6, pl)
      label(ctx, '♥', p.x, p.y, 23, { angle: this.angle(pl), fill: i < this.hearts[pl] ? '#FFF1F3' : 'rgba(36,33,59,0.35)' })
    }
    if (this.timeLeft < 30) this.drawClock(ctx, this.timeLeft, DURATION, this.W - 22, this.H - 30, 16)
  }

  touchDown(id, x, y, pl) {
    const s = this.ships[pl]
    if (s.id !== null) return
    s.id = id
    s.want = this.lp(x, y, pl).x
  }

  touchMove(id, x, y, pl) {
    const s = this.ships[pl]
    s.id ??= id
    if (s.id === id) s.want = this.lp(x, y, pl).x
  }

  touchUp(id, x, y, pl) { if (this.ships[pl].id === id) this.ships[pl].id = null }

  fire(pl) {
    const s = this.ships[pl], p = this.sp(s.x, SHIP_Y + 34, pl)
    for (const a of s.power > 0 ? [-0.22, 0, 0.22] : [0]) {
      const d = this.sv(Math.sin(a) * SHOT_V, Math.cos(a) * SHOT_V, pl)
      this.shots.push({ pl, x: p.x, y: p.y, vx: d.x, vy: d.y })
    }
    s.reload = EVERY
    s.fired = this.time
    sfx('tick')
  }

  tick(dt) {
    if (!this.running) return
    this.clock += dt
    this.timeLeft -= dt
    for (const pl of PLAYERS) {
      const s = this.ships[pl], want = Math.max(22, Math.min(this.W - 22, s.want))
      s.x += Math.max(-MAX_V * dt, Math.min(MAX_V * dt, want - s.x))
      s.reload -= dt
      s.power -= dt
      if (s.id !== null && s.reload <= 0) this.fire(pl)
    }
    for (const b of this.rocks) {
      if (!b.on) {
        if (this.clock >= b.wake) {
          // Always from the middle, and never already heading for somebody.
          const side = this.rocks.filter(o => o.on).length % 2 ? 1 : -1
          Object.assign(b, { on: true, x: this.w / 2 + side * this.W * 0.22, y: this.midY, vx: -side * 45, vy: 0, born: this.time })
        }
        continue
      }
      b.spin += dt * (0.8 + Math.hypot(b.vx, b.vy) * 0.01)
      clampSpeed(b, VMAX)
      for (const pl of PLAYERS) if (this.lp(b.x, b.y, pl).y < GROUND + b.r * 0.4) this.crash(b, pl)
      if (this.over) return
    }
    this.moveStar(dt)
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.x < this.field.x || s.x > this.field.x + this.W || s.y < -20 || s.y > this.h + 20) return false
      const b = this.rocks.find(o => o.on && Math.hypot(o.x - s.x, o.y - s.y) < o.r + 6)
      if (b) {
        // Mostly along the shot, a little away from where it hit.
        const nx = b.x - s.x, ny = b.y - s.y, l = Math.hypot(nx, ny) || 1
        b.vx += ((s.vx / SHOT_V) * 0.6 + (nx / l) * 0.5) * PUSH / b.m
        b.vy += ((s.vy / SHOT_V) * 0.6 + (ny / l) * 0.5) * PUSH / b.m
        this.spark(s.x, s.y, 0.25, ['#9AC6FF', '#FFA3AD'][s.pl])
        sfx('tap')
        return false
      }
      const st = this.star
      if (st && Math.hypot(st.x - s.x, st.y - s.y) < 22) {
        this.star = null
        this.nextStar = this.clock + 13
        this.ships[s.pl].power = 6
        this.confetti(st.x, st.y, [PLAYER_COLOR[s.pl], C.yellow, C.white], 16)
        this.pop('Triple shot!', { players: [s.pl], size: 34, color: C.yellow, hold: 0.4 })
        return false
      }
      return true
    })
    if (this.timeLeft <= 0) this.finish(leader(this.hearts))
  }

  /** A star crosses the middle now and then: whoever hits it fires three shots at once for a while. */
  moveStar(dt) {
    if (!this.star && this.clock > this.nextStar) this.star = { x: this.field.x + 14, y: this.midY, vx: 75 * (Math.random() < 0.5 ? 1 : -1) }
    const s = this.star
    if (!s) return
    if (s.vx < 0 && !s.in) s.x = this.field.x + this.W - 14
    s.in = true
    s.x += s.vx * dt
    if (s.x < this.field.x || s.x > this.field.x + this.W) {
      this.star = null
      this.nextStar = this.clock + 9
    }
  }

  crash(b, pl) {
    this.hearts[pl]--
    b.on = false
    b.wake = this.clock + 1.3
    this.puff(b.x, b.y, '#FFB35C', 22, 9)
    this.spark(b.x, b.y, 1.2)
    this.joy = { pl: other(pl), t: this.time }
    this.shake(10)
    sfx('boom')
    buzz(50)
    this.pop('Hit!', { players: [pl], size: 44, color: C.red })
    if (this.hearts[pl] <= 0) this.finish(other(pl))
  }
}
