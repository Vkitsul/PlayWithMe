// Robot Boxing: tap left or right to punch with that glove, hold both sides to guard. Punches and guarding use up
// energy; a punch that lands while the other one is winding up counts double. First to 2 knockouts.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { THREE, View3D, outline, toon, block } from '../three-kit.js'

const WIN = 2, LIFE = 14, ENERGY = 5, WIND = 0.15, OUT = 0.09, BACK = 0.2, REST = 0.62, GUARD = 0.9, STAND = 74

export class RobotBoxing extends Scene {
  get hint() { return 'Tap left or right to punch · hold both to guard' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.p = PLAYERS.map(() => ({}))
    this.fresh()
    this.running = false
  }

  fresh() {
    this.p.forEach(p => Object.assign(p, { life: LIFE, shown: LIFE, energy: ENERGY, ids: p.ids ?? new Map(), punch: null, hit: -9, side: 0, tired: false, guard: 0, down: null, x: 0 }))
  }

  begin() {
    this.running = true
    this.pop('Fight!', { size: 46, color: C.yellow, hold: 0.2 })
  }

  guarding(p) { return !p.tired && !p.down && [...p.ids.values()].includes(-1) && [...p.ids.values()].includes(1) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    const s = Math.min(this.W / 2 - 6, this.H * 0.66), x = this.w / 2 - s, y = this.midY - s
    box(ctx, x - 6, y + 4, s * 2 + 12, s * 2 + 12, 'rgba(36,33,59,0.3)', { r: 26 })
    box(ctx, x - 8, y - 8, s * 2 + 16, s * 2 + 16, '#3B3F7A', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, x + 6, y + 6, s * 2 - 12, s * 2 - 12, '#DCEBFA', { stroke: C.ink, line: 4, r: 16 })
    for (let i = 1; i < 6; i++) seg(ctx, x + 8, y + (s * 2 * i) / 6, x + s * 2 - 8, y + (s * 2 * i) / 6, 'rgba(90,130,190,0.14)', 4)
    circle(ctx, this.w / 2, this.midY, s * 0.42)
    ctx.lineWidth = 7
    ctx.strokeStyle = 'rgba(90,130,190,0.25)'
    ctx.stroke()
    for (const pl of PLAYERS) this.local(ctx, pl, () => seg(ctx, this.W / 2 - s + 12, this.H - s + 18, this.W / 2 + s - 12, this.H - s + 18, PLAYER_COLOR[pl], 7))
  }

  robot3(pl) {
    const g = new THREE.Group(), body = new THREE.Group(), color = PLAYER_COLOR[pl], dark = pl ? '#B52F45' : '#2559B8'
    const put = (parent, geo, c, x, y, z, grow = [1.1, 1.1, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      parent.add(m)
      return m
    }
    const chest = block(color, 66, 34, 44)
    body.add(chest)
    put(body, new THREE.CylinderGeometry(9, 9, 5, 18), '#FFC93D', 0, 35, 12, [1.16, 1.2, 1.16])
    for (const k of [-1, 1]) put(body, new THREE.SphereGeometry(14, 18, 12), dark, k * 35, 24, 0)
    const head = new THREE.Group()
    const skull = block('#E6ECF6', 42, 30, 34)
    skull.position.y = 34
    head.add(skull)
    // The face looks up at the camera, towards the other robot.
    const screen = new THREE.Mesh(new THREE.BoxGeometry(32, 1, 20), toon('#24213B'))
    screen.position.set(0, 64.6, -4)
    head.add(screen)
    g.eyes = [-1, 1].map(k => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(7, 1, 9), new THREE.MeshBasicMaterial({ color: '#7CFFB2' }))
      e.position.set(k * 8, 65.4, -5)
      head.add(e)
      return e
    })
    put(head, new THREE.CylinderGeometry(2, 2, 10, 8), '#8A94B0', 0, 64, 15, [1.5, 1.05, 1.5]).rotation.x = 1
    put(head, new THREE.SphereGeometry(5.5, 14, 10), '#FFC93D', 0, 67, 20, [1.2, 1.2, 1.2])
    for (const k of [-1, 1]) put(head, new THREE.CylinderGeometry(6, 6, 6, 14), dark, k * 23, 50, 0, [1.15, 1.2, 1.15]).rotation.z = Math.PI / 2
    body.add(head)
    g.head = head
    g.gloves = [-1, 1].map(() => {
      const glove = new THREE.Group()
      put(glove, new THREE.SphereGeometry(17, 22, 16), color, 0, 0, 0).scale.set(1, 0.9, 1.1)
      put(glove, new THREE.SphereGeometry(8, 14, 10), color, 12, 0, 5)
      put(glove, new THREE.CylinderGeometry(11, 11, 8, 18), '#FFFDF7', 0, 0, 16, [1.12, 1.1, 1.12]).rotation.x = Math.PI / 2
      body.add(glove)
      return glove
    })
    g.arms = [-1, 1].map(() => {
      const arm = outline(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 1, 12), toon('#8A94B0')), [1.3, 1, 1.3])
      arm.castShadow = true
      body.add(arm)
      return arm
    })
    g.add(body)
    g.body = body
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this), s = Math.min(this.W / 2 - 6, this.H * 0.66), c = { x: this.w / 2, y: this.midY }
    for (const x of [-1, 1]) for (const y of [-1, 1]) v.at(v.add(block(y > 0 ? PLAYER_COLOR[0] : PLAYER_COLOR[1], 20, 44, 20)), { x: c.x + x * s, y: c.y + y * s })
    for (const [h, color] of [[18, '#FFFDF7'], [34, '#FF5A6B']]) for (const [a, b] of [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]]) {
      const rope = v.wall(color, { x: c.x + a[0] * s, y: c.y + a[1] * s }, { x: c.x + b[0] * s, y: c.y + b[1] * s }, 5, 5)
      rope.position.y = h
    }
    this.robots3 = PLAYERS.map(pl => v.add(this.robot3(pl)))
    return v
  }

  /** How far out the punching glove is, from -0.35 (wound up) to 1. */
  reach(p) {
    if (!p.punch) return 0
    const t = this.time - p.punch.t0
    if (t < WIND) return -0.35 * Math.sin((t / WIND) * Math.PI / 2)
    if (t < WIND + OUT) return -0.35 + 1.35 * ((t - WIND) / OUT)
    return Math.max(0, 1 - (t - WIND - OUT) / BACK)
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    PLAYERS.forEach(pl => {
      const p = this.p[pl], m = this.robots3[pl], hurt = Math.max(0, 1 - (t - p.hit) / 0.35), k = this.reach(p)
      const down = p.down ? Math.min(1, (t - p.down) / 0.5) : 0, g = p.guard
      const sway = Math.sin(t * 5 + pl * 2) * 3 * (1 - g)
      v.at(m, this.sp(this.W / 2 + sway + p.side * hurt * -9, this.H - STAND - hurt * 16 + Math.max(0, k) * 12, pl))
      m.body.rotation.set(down * 1.3, p.side * hurt * 0.4 + (p.punch ? -p.punch.side * k * 0.22 : 0), p.side * hurt * 0.35)
      m.body.position.y = down ? Math.sin(Math.min(1, down) * Math.PI) * 30 : Math.abs(Math.sin(t * 5 + pl)) * 2
      m.head.position.x = p.side * hurt * -6
      m.head.rotation.y = this.over && this.won === pl ? Math.sin(t * 10) * 0.4 : 0
      m.eyes.forEach(e => {
        e.material.color.set(p.down ? '#FF5A6B' : p.tired ? '#FFC93D' : '#7CFFB2')
        e.scale.z = hurt > 0.3 || p.down ? 0.25 : p.tired ? 0.5 : 1
      })
      ;[-1, 1].forEach((s, i) => {
        const mine = p.punch?.side === s ? k : 0, x = s * (30 - g * 14 - Math.max(0, mine) * 18), z = -34 - mine * 62 - g * 8, cheer = this.over && this.won === pl ? Math.abs(Math.sin(t * 9 + i)) * 26 : 0
        m.gloves[i].position.set(x, 26 + g * 16 + Math.max(0, mine) * 8 + cheer, z)
        m.gloves[i].scale.setScalar(1 + Math.max(0, mine) * 0.16)
        m.gloves[i].scale.x *= s
        const ax = s * 34, dx = x - ax, dz = z + 2, len = Math.hypot(dx, dz)
        m.arms[i].position.set((x + ax) / 2, 24, (z + 2) / 2)
        m.arms[i].scale.y = Math.max(1, len - 12)
        m.arms[i].rotation.set(Math.PI / 2, 0, Math.atan2(dx, -dz))
      })
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      p.shown += (p.life - p.shown) * 0.12
      // Life and energy.
      const q = this.sp(this.W / 2, 78, pl)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -104, -13, 208, 24, C.ink, { r: 12 })
      box(ctx, -100, -10, 200, 18, '#5A5675', { r: 9 })
      if (p.shown > 0.3) box(ctx, -100, -10, Math.max(16, 200 * (p.shown / LIFE)), 18, '#FFFDF7', { r: 9 })
      if (p.life > 0) box(ctx, -100, -10, Math.max(16, 200 * (p.life / LIFE)), 18, p.life < LIFE * 0.3 ? '#FF5A6B' : '#5DC77D', { r: 9 })
      for (let i = 0; i < ENERGY; i++) {
        const full = Math.max(0, Math.min(1, p.energy - i)), x = (i - (ENERGY - 1) / 2) * 24
        box(ctx, x - 10, 16, 20, 13, C.ink, { r: 6 })
        if (full > 0.05) box(ctx, x - 7.5, 18.5, 15 * full, 8, p.tired ? '#FF8F3A' : '#FFC93D', { r: 3 })
      }
      if (p.tired) label(ctx, 'Tired!', 0, 42, 17, { fill: '#FFC93D' })
      ctx.restore()
      for (const s of [-1, 1]) {
        const b = this.sp(this.W / 2 + s * (this.W / 2 - 54), 32, pl), on = [...p.ids.values()].includes(s)
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -50, -22, 100, 48, C.ink, { r: 24 })
        box(ctx, -50, -24 + (on ? 4 : 0), 100, 46, on ? '#FFE08A' : PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 23 })
        label(ctx, 'Punch', 0, on ? 3 : -1, 18)
        ctx.restore()
      }
      // Rounds won.
      for (let i = 0; i < WIN; i++) {
        const r = this.sp(this.W / 2 + (i - (WIN - 1) / 2) * 26, 30, pl), on = i < this.score[pl]
        circle(ctx, r.x, r.y, 10)
        ctx.fillStyle = on ? C.yellow : 'rgba(36,33,59,0.35)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      if (p.guard > 0.6) {
        const c = this.sp(this.W / 2, this.H - STAND + 42, pl)
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(this.angle(pl))
        ctx.beginPath()
        ctx.arc(0, 44, 74, -Math.PI * 0.75, -Math.PI * 0.25)
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(140,220,255,0.85)'
        ctx.stroke()
        ctx.restore()
      }
    }
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1
    p.ids.set(id, side)
    if (!this.running || this.over) return
    // The second finger turns a punch that has not left yet into a guard.
    if (this.guarding(p)) {
      if (p.punch && this.time - p.punch.t0 < WIND) p.punch = null
      return
    }
    if (p.punch || p.tired || p.down || p.energy < 1 || this.time - p.hit < 0.16) return
    p.energy -= 1
    p.punch = { side, t0: this.time, done: false }
  }

  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], up = this.guarding(p) && !p.punch
      p.guard += ((up ? 1 : 0) - p.guard) * Math.min(1, dt * 16)
      if (!this.running) continue
      p.energy = Math.min(ENERGY, p.energy + (up ? -GUARD : p.punch ? 0 : 1 / REST) * dt)
      if (p.energy <= 0) {
        p.energy = 0
        p.tired = true
      }
      if (p.tired && p.energy >= 2.5) p.tired = false
      if (!p.punch) continue
      const age = t - p.punch.t0
      if (age > WIND + OUT + BACK) p.punch = null
      else if (age >= WIND + OUT * 0.8 && !p.punch.done) {
        p.punch.done = true
        this.land(pl)
      }
    }
  }

  land(pl) {
    const p = this.p[pl], o = this.p[other(pl)], at = this.sp(this.W / 2 + p.punch.side * 8, this.H + 34, pl)
    if (o.down) return
    if (o.guard > 0.5) {
      // Blocked: it costs the puncher.
      p.energy = Math.max(0, p.energy - 1)
      this.spark(at.x, at.y, 0.6, '#BFE8FF')
      sfx('tap')
      return buzz(8)
    }
    const counter = o.punch && !o.punch.done && this.time - o.punch.t0 < WIND + OUT, n = counter ? 2 : 1
    o.life -= n
    o.hit = this.time
    o.side = -p.punch.side
    if (counter) {
      o.punch = null
      this.pop('Counter!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.42 }, size: 34, color: C.yellow, hold: 0.2 })
    }
    this.spark(at.x, at.y, 0.8 + n * 0.3, C.yellow)
    this.shake(3 + n * 2)
    sfx(counter ? 'big' : 'hit')
    buzz(16 + n * 8)
    if (o.life <= 0) this.knockout(pl)
  }

  knockout(pl) {
    const o = this.p[other(pl)], at = this.sp(this.W / 2, this.H - STAND, other(pl))
    this.running = false
    o.life = 0
    o.down = this.time
    this.score[pl]++
    this.puff(at.x, at.y, '#FFF6E4', 18, 9)
    this.confetti(at.x, at.y, [PLAYER_COLOR[pl], C.white, C.yellow], 34)
    this.pop('K.O.!', { players: [pl], size: 60, color: C.yellow, hold: 0.8 })
    this.pop('Down!', { players: [other(pl)], size: 40, hold: 0.8 })
    sfx('boom')
    if (this.score[pl] >= WIN) return this.after(1, () => this.finish(pl))
    this.after(2, () => {
      this.fresh()
      this.pop('Round ' + (this.score[0] + this.score[1] + 1), { size: 42, color: C.yellow })
      this.after(0.9, () => { this.running = true })
    })
  }
}
