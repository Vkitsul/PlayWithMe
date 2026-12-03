// Castle Siege: pull back from your cannon and let go; the ball flies over in an arc. Towers take two hits, the keep
// three. The wind drifts every shot. Knock down the whole castle, or have more standing when time is up.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, ball, block, blob, outline, toon } from '../three-kit.js'

const DURATION = 90, RELOAD = 0.9, PULL = 110, BLAST = 34, GUN_Y = 128

export class CastleSiege extends Scene {
  get hint() { return 'Pull back and let go · mind the wind' }

  build() {
    const { W, H } = this
    this.timeLeft = DURATION
    // Local spots: two towers in front, two behind, the keep in the middle.
    this.castles = PLAYERS.map(() => [
      { x: W * 0.17, y: 78, hp: 2 }, { x: W * 0.83, y: 78, hp: 2 }, { x: W * 0.3, y: 24, hp: 2 }, { x: W * 0.7, y: 24, hp: 2 }, { x: W * 0.5, y: 56, hp: 3, keep: true },
    ].map(b => ({ ...b, full: b.hp, hit: -9 })))
    this.guns = PLAYERS.map(() => ({ pull: null, id: null, ready: 0, kick: -9, a: Math.PI / 2 }))
    this.balls = []
    this.wind = 0
    this.windTo = 0
    this.nextWind = 5
    this.reach = H * 2 - 20
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // A river between the two castles.
    const wave = (dy, k) => {
      ctx.beginPath()
      ctx.moveTo(-10, this.midY + dy)
      for (let x = -10; x <= this.w + 10; x += 12) ctx.lineTo(x, this.midY + dy + Math.sin(x * 0.03 + k) * 6)
    }
    for (const [half, fill] of [[34, C.ink], [30, '#E8D5A0'], [24, '#3FA9E0']]) {
      wave(-half, 0)
      for (let x = this.w + 10; x >= -10; x -= 12) ctx.lineTo(x, this.midY + half + Math.sin(x * 0.03 + 0) * 6)
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    for (const dy of [-10, 2, 13]) {
      wave(dy, 0.6)
      ctx.setLineDash([26, 34])
      ctx.lineDashOffset = dy * 7
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.stroke()
      ctx.setLineDash([])
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, this.W * 0.06, -4, this.W * 0.88, 106, '#D9C59A', { stroke: C.ink, line: 4, r: 26 })
      for (let i = 0; i < 12; i++) box(ctx, this.W * 0.09 + ((i * 61) % (this.W * 0.78)), 4 + ((i * 37) % 84), 16, 9, 'rgba(120,90,40,0.16)', { r: 4 })
    })
  }

  tower3(pl, keep) {
    const g = new THREE.Group(), color = PLAYER_COLOR[pl], stone = '#B9BFD0', dark = '#9AA2B8'
    const w = keep ? 54 : 38, h = keep ? 34 : 24
    const base = new THREE.Group()
    base.add(block(stone, w, h, w))
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const c = block(dark, w * 0.28, 12, w * 0.28)
      c.position.set(x * w * 0.36, h, z * w * 0.36)
      base.add(c)
    }
    const door = block('#7A4A2A', w * 0.3, h * 0.5, 4)
    door.position.set(0, 0, w * 0.5)
    base.add(door)
    g.add(base)
    // The flag leans towards its owner so both see it.
    const pole = new THREE.Group()
    const stick = outline(new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 40, 10), toon('#FFFDF7')), [1.6, 1.04, 1.6])
    stick.position.y = 20
    const cloth = outline(new THREE.Mesh(new THREE.BoxGeometry(keep ? 30 : 22, keep ? 18 : 14, 2.5), toon(color)), [1.1, 1.14, 1.8])
    cloth.position.set(keep ? 15 : 11, 32, 0)
    pole.add(stick, cloth)
    pole.position.y = h
    pole.rotation.x = -0.95
    g.add(pole)
    if (keep) {
      const king = blob(color, 15, 0)
      king.position.set(0, h, 6)
      pole.position.z = -14
      g.add(king)
      g.king = king
    }
    g.base = base
    g.pole = pole
    g.cloth = cloth
    g.rotation.y = this.angle(pl)
    return g
  }

  gun3(pl) {
    const g = new THREE.Group(), turret = new THREE.Group()
    const bed = block('#8A5A33', 30, 12, 34)
    g.add(bed)
    for (const k of [-1, 1]) {
      const wheel = outline(new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 6, 20), toon('#5E3B20')), [1.12, 1.3, 1.12])
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(k * 19, 11, 4)
      wheel.castShadow = true
      g.add(wheel)
    }
    const barrel = outline(new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 42, 20), toon('#3B3F5C')), [1.12, 1.04, 1.12])
    barrel.rotation.x = -Math.PI / 2 + 0.5
    barrel.position.set(0, 24, -8)
    barrel.castShadow = true
    const ring = outline(new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 7, 20), toon(PLAYER_COLOR[pl])), [1.1, 1.2, 1.1])
    ring.rotation.copy(barrel.rotation)
    ring.position.set(0, 32, -24)
    turret.add(barrel, ring)
    g.add(turret)
    g.turret = turret
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.towers3 = this.castles.map((c, pl) => c.map(b => {
      const m = v.add(this.tower3(pl, b.keep))
      if (m.king) v.ticks.push(m.king.tick)
      return m
    }))
    this.guns3 = PLAYERS.map(pl => v.add(this.gun3(pl)))
    // Battlements in front and some trees on the grass, only for looks.
    for (const pl of PLAYERS) {
      const { W } = this
      for (const [a, b] of [[0.08, 0.4], [0.6, 0.92]]) {
        v.wall('#A4ABBF', this.sp(W * a, 106, pl), this.sp(W * b, 106, pl), 10, 14)
        for (let i = 0; i < 5; i++) v.at(v.add(block('#C9CEDB', 13, 9, 14)), this.sp(W * (a + (b - a) * (i / 4)), 106, pl), 14)
      }
      for (const [x, y, k] of [[0.05, 178, 1], [0.16, 214, 0.8], [0.95, 196, 0.95], [0.06, 290, 0.75], [0.93, 278, 0.8]]) {
        const tree = new THREE.Group()
        for (const [dx, dy, dz, r, fill] of [[0, 18, 0, 24, '#3F9A4E'], [14, 16, 10, 15, '#3F9A4E'], [-13, 16, 9, 16, '#3F9A4E'], [-5, 30, -6, 14, '#62BF62']]) {
          const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), toon(fill)), [1.1, 1.1, 1.1])
          m.position.set(dx, dy, dz)
          m.castShadow = true
          tree.add(m)
        }
        tree.scale.setScalar(k)
        tree.rotation.y = x * 9
        if (y < this.H - 110) v.at(v.add(tree), this.sp(W * x, y, pl))
      }
    }
    this.shots3 = new Pieces(v, () => ball('#3B3F5C', 10))
    return v
  }

  gunAt(pl) { return this.sp(this.W / 2, GUN_Y, pl) }

  /** Launch from a pull: a direction and how far it lands, in scene pixels. */
  aim(pl) {
    const g = this.guns[pl]
    if (!g.pull) return null
    const l = Math.hypot(g.pull.x, g.pull.y)
    if (l < 14) return null
    // Pulling back and pushing forward both work: the shot always goes towards the other half.
    const up = pl ? 1 : -1, sign = Math.sign(g.pull.y) === up ? 1 : -1
    let dx = g.pull.x * sign / l, dy = g.pull.y * sign / l
    if (Math.abs(dy) < 0.35) return null
    const far = Math.min(1, l / PULL) * this.reach
    return { dx, dy, far, k: Math.min(1, l / PULL) }
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      this.castles[pl].forEach((b, i) => {
        const m = this.towers3[pl][i], age = t - b.hit, dead = b.hp <= 0
        const sink = dead ? Math.min(1, age / 0.45) : 0, jolt = age < 0.5 ? Math.exp(-7 * age) * Math.sin(40 * age) : 0
        v.at(m, this.sp(b.x, b.y, pl), 0)
        m.rotation.z = jolt * 0.2 + (dead ? sink * 0.16 : (b.full - b.hp) * 0.05)
        m.base.scale.set(1, dead ? 1 - sink * 0.75 : 1 - (b.full - b.hp) * 0.13, 1)
        m.pole.visible = !dead
        m.cloth.rotation.y = Math.sin(t * 5 + i) * 0.25
        m.pole.position.y = (b.keep ? 34 : 24) * m.base.scale.y
        m.pole.rotation.y = this.wind * (pl ? -0.5 : 0.5)
        if (m.king) {
          m.king.position.y = 34 * m.base.scale.y
          m.king.look(0, -1)
        }
      })
      const g = this.guns[pl], m = this.guns3[pl], p = this.gunAt(pl), a = this.aim(pl), back = Math.max(0, 1 - (t - g.kick) / 0.25)
      if (a) g.a = Math.atan2(a.dy, a.dx)
      const yaw = -(g.a + Math.PI / 2)
      v.at(m, { x: p.x - Math.cos(g.a) * back * 10, y: p.y - Math.sin(g.a) * back * 10 })
      m.rotation.y = yaw
      m.turret.rotation.x = a ? 0.25 * (1 - a.k) : 0
    }
    this.shots3.begin()
    for (const b of this.balls) {
      const k = b.t / b.dur, h = Math.sin(k * Math.PI) * 150
      this.shots3.put('shot', { x: b.x, y: b.y }, 14 + h, 1)
    }
    v.draw(ctx)
    for (const b of this.balls) if (b.t / b.dur > 0.55) {
      circle(ctx, b.x, b.y, 24 * (1.4 - b.t / b.dur))
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(36,33,59,0.5)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const a = this.aim(pl), p = this.gunAt(pl)
      if (a && this.running) {
        // Dots for the first stretch only: the rest is up to the player.
        for (let i = 1; i <= 7; i++) {
          const d = (a.far * i) / 16
          circle(ctx, p.x + a.dx * d, p.y + a.dy * d, 6 - i * 0.5)
          ctx.fillStyle = C.white
          ctx.fill()
          ctx.lineWidth = 2
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
      }
      // The wind, as each player sees it.
      const q = this.sp(this.W - 44, this.H - 62, pl), w = this.wind * (pl ? -1 : 1)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -38, -17, 76, 34, 'rgba(36,33,59,0.7)', { r: 17 })
      const len = 22 * Math.abs(w), s = Math.sign(w) || 1
      ctx.beginPath()
      ctx.moveTo(-s * len, 0)
      ctx.lineTo(s * len, 0)
      ctx.lineTo(s * (len - 8), -7)
      ctx.moveTo(s * len, 0)
      ctx.lineTo(s * (len - 8), 7)
      ctx.lineWidth = 4
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.strokeStyle = Math.abs(w) > 0.6 ? C.yellow : C.white
      if (len > 4) ctx.stroke()
      else label(ctx, 'calm', 0, 1, 14, { outline: null })
      ctx.restore()
      const g = this.guns[pl]
      if (t < g.ready) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - (g.ready - t) / RELOAD))
        ctx.lineWidth = 5
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'
        ctx.stroke()
      }
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 38, this.H - 62, 18)
  }

  touchDown(id, x, y, pl) {
    const g = this.guns[pl]
    if (g.id !== null) return
    Object.assign(g, { id, ox: x, oy: y, pull: { x: 0, y: 0 } })
  }

  touchMove(id, x, y, pl) {
    const g = this.guns[pl]
    if (g.id === null) return this.touchDown(id, x, y, pl)
    if (g.id === id) g.pull = { x: x - g.ox, y: y - g.oy }
  }

  touchUp(id, x, y, pl) {
    const g = this.guns[pl]
    if (g.id !== id) return
    const a = this.aim(pl)
    g.id = null
    g.pull = null
    if (a && this.running && this.time >= g.ready) this.fire(pl, a)
  }

  fire(pl, a) {
    const g = this.guns[pl], p = this.gunAt(pl)
    g.ready = this.time + RELOAD
    g.kick = this.time
    const dur = 0.6 + (a.far / this.reach) * 0.9
    this.balls.push({ pl, x: p.x, y: p.y, vx: (a.dx * a.far) / dur, vy: (a.dy * a.far) / dur, t: 0, dur })
    this.puff(p.x + a.dx * 40, p.y + a.dy * 40, '#FFFFFF', 10, 4)
    sfx('boom')
    buzz(20)
  }

  tick(dt) {
    if (!this.running) return
    this.timeLeft = Math.max(0, this.timeLeft - dt)
    this.nextWind -= dt
    if (this.nextWind <= 0) {
      this.nextWind = 6 + Math.random() * 3
      this.windTo = Math.random() * 2 - 1
    }
    this.wind += (this.windTo - this.wind) * Math.min(1, dt * 1.5)
    for (const b of this.balls) {
      b.t += dt
      b.vx += this.wind * 70 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.t >= b.dur) this.land(b)
    }
    this.balls = this.balls.filter(b => b.t < b.dur)
    // Both last hits at the same moment make a draw.
    const down = this.castles.map(c => c.every(q => q.hp <= 0))
    if (down[0] || down[1]) {
      this.running = false
      return this.finish(down[0] && down[1] ? null : down[0] ? 1 : 0)
    }
    if (this.timeLeft <= 0) {
      this.running = false
      const left = this.castles.map(c => c.reduce((n, b) => n + Math.max(0, b.hp), 0))
      this.finish(leader(left))
    }
  }

  land(b) {
    const pl = other(b.pl), hits = this.castles[pl].filter(q => {
      const p = this.sp(q.x, q.y, pl)
      return q.hp > 0 && Math.hypot(p.x - b.x, p.y - b.y) < BLAST + (q.keep ? 10 : 0)
    })
    if (!hits.length) {
      const water = Math.abs(b.y - this.midY) < 26
      this.puff(b.x, b.y, water ? '#BFE8FF' : '#E8C98A', 14, 6)
      sfx(water ? 'splash' : 'splat')
      return
    }
    for (const q of hits) {
      q.hp--
      q.hit = this.time
      if (q.hp <= 0) {
        const p = this.sp(q.x, q.y, pl)
        this.puff(p.x, p.y, '#C8CCDA', 26, 9)
        this.confetti(p.x, p.y, [PLAYER_COLOR[b.pl], C.white, C.yellow], q.keep ? 34 : 18)
        this.pop(q.keep ? 'The keep falls!' : 'Down it goes!', { players: [b.pl], size: 36, color: C.yellow })
      }
    }
    this.spark(b.x, b.y, 1.6, C.yellow)
    this.puff(b.x, b.y, '#FFB85C', 18, 7)
    this.shake(9)
    sfx('big')
    buzz(35)
  }
}
