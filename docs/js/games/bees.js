// Busy Bees: draw the flight of your bee with a finger. Gather nectar, carry it home to the hive, and mind the spider
// and the other bee, who steals from whoever carries more.

import { Scene, PLAYERS, leader, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'

const TIME = 60, SPEED = 165, FULL = 5, R = 17, REGROW = 5, STUN = 1.3

export class BusyBees extends Scene {
  get hint() { return 'Draw a path from your bee · bring nectar home' }

  build() {
    this.score = [0, 0]
    this.left = TIME
    this.running = false
    this.draws = [null, null]
    this.hive = PLAYERS.map(pl => this.sp(this.W / 2, 42, pl))
    // Flowers come in pairs, one for each end, and a big one in the middle.
    this.flowers = [{ x: this.w / 2, y: this.midY, big: true, full: true, t: 0, hue: 0 }]
    const spots = []
    for (let i = 0; spots.length < 6 && i < 900; i++) {
      const s = { x: 34 + Math.random() * (this.W - 68), y: 108 + Math.random() * (this.H - 150) }
      const all = [...spots.flatMap(q => [q, { x: this.W - q.x, y: 2 * this.H - q.y }]), { x: this.W / 2, y: this.H }]
      if (all.every(q => Math.hypot(q.x - s.x, q.y - s.y) > (i < 500 ? 84 : 66))) spots.push(s)
    }
    spots.forEach((s, i) => PLAYERS.forEach(pl => this.flowers.push({ ...this.sp(s.x, s.y, pl), full: true, t: 0, hue: 1 + (i % 4) })))
    this.bee = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, 112, pl), vx: 0, vy: 0, path: [], load: 0, stun: -9, safe: -9, a: 0, pl }))
    // Two spiders walk opposite rounds, mirrored.
    this.webs = PLAYERS.map(pl => ({ pl, u: 0, x: 0, y: 0 }))
    this.crawl(0)
  }

  begin() { this.running = true }

  crawl(dt) {
    this.walk = (this.walk ?? Math.random() * 6) + dt * 0.55
    for (const s of this.webs) {
      const u = this.walk, l = { x: this.W / 2 + Math.sin(u) * this.W * 0.38, y: this.H * 0.62 + Math.sin(u * 2.3) * this.H * 0.16 }
      Object.assign(s, this.sp(l.x, l.y, s.pl))
    }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    const f = this.field
    ctx.fillStyle = 'rgba(150,215,120,0.8)'
    ctx.beginPath()
    ctx.roundRect(f.x - 4, f.y - 4, f.w + 8, f.h + 8, 30)
    ctx.fill()
    for (let i = 0; i < 70; i++) {
      const x = f.x + ((i * 97) % f.w), y = f.y + ((i * 151) % f.h)
      ctx.beginPath()
      ctx.moveTo(x - 6, y)
      ctx.lineTo(x - 3, y - 9)
      ctx.lineTo(x, y)
      ctx.lineTo(x + 4, y - 8)
      ctx.lineTo(x + 6, y)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(60,140,60,0.45)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const h = this.hive[pl]
      circle(ctx, h.x, h.y, 50)
      ctx.fillStyle = pl ? 'rgba(255,90,107,0.35)' : 'rgba(62,139,255,0.35)'
      ctx.fill()
      ctx.setLineDash([8, 8])
      ctx.lineWidth = 4
      ctx.strokeStyle = '#FFFDF7'
      ctx.stroke()
      ctx.setLineDash([])
    }
  }

  flower3(f) {
    const g = new THREE.Group(), r = f.big ? 20 : 13, color = ['#FF8FC4', '#FFFDF7', '#B98CFF', '#FF9E5E', '#FF7A8A'][f.hue], n = f.big ? 8 : 6
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, m = outline(new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 14, 10), toon(color)), [1.16, 1.2, 1.16])
      m.scale.set(1, 0.4, 0.8)
      m.position.set(Math.cos(a) * r, 5, Math.sin(a) * r)
      m.rotation.y = -a
      m.castShadow = true
      g.add(m)
    }
    g.heart = outline(new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 18, 12), toon('#FFC93D')), [1.12, 1.15, 1.12])
    g.heart.scale.y = 0.6
    g.heart.position.y = 8
    g.add(g.heart)
    g.drop = outline(new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 14, 12), toon('#FFE45C')), [1.18, 1.18, 1.18])
    g.drop.position.y = 20
    g.add(g.drop)
    return g
  }

  bee3(pl) {
    const g = new THREE.Group(), b = blob(PLAYER_COLOR[pl], R, 0), ink = toon(C.ink)
    g.add(b)
    g.head = b
    // Stripes round the back.
    for (const [z, k] of [[0.42, 0.95], [0.75, 0.72]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(R * k, 3, 8, 26), ink)
      m.position.set(0, R, R * z)
      g.add(m)
    }
    g.wings = [-1, 1].map(s => {
      const w = new THREE.Mesh(new THREE.SphereGeometry(R * 0.8, 16, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8 }))
      w.scale.set(1, 0.12, 0.55)
      const pivot = new THREE.Group()
      pivot.position.set(s * R * 0.5, R * 1.7, R * 0.35)
      w.position.x = s * R * 0.75
      pivot.add(w)
      g.add(pivot)
      return pivot
    })
    return g
  }

  spider3() {
    const g = new THREE.Group(), b = blob('#6a5a8a', 15, 0), ink = toon(C.ink)
    g.add(b)
    g.head = b
    g.legs = []
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(2.3, 18, 4, 8), ink)
      leg.rotation.z = Math.PI / 2
      leg.position.set(s * 18, 6, 0)
      const p = new THREE.Group()
      p.rotation.y = s * (i - 1.5) * 0.42
      p.userData = { s, i }
      p.add(leg)
      g.add(p)
      g.legs.push(p)
    }
    return g
  }

  hive3(pl) {
    const g = new THREE.Group()
    for (const [r, y] of [[33, 8], [29, 20], [22, 31], [12, 40]]) {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), toon(y % 16 === 8 || y === 31 ? '#F0B64C' : '#FFD27A')), [1.08, 1.12, 1.08])
      m.scale.y = 0.4
      m.position.y = y
      m.castShadow = true
      g.add(m)
    }
    const top = outline(new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), toon(PLAYER_COLOR[pl])), [1.2, 1.2, 1.2])
    top.position.y = 48
    g.add(top)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    PLAYERS.forEach(pl => v.at(v.add(this.hive3(pl)), this.hive[pl]))
    this.flowers3 = this.flowers.map(f => {
      const m = v.add(this.flower3(f))
      v.at(m, f)
      return m
    })
    this.bees3 = PLAYERS.map(pl => {
      const m = v.add(this.bee3(pl))
      v.ticks.push(m.head.tick)
      return m
    })
    this.spiders3 = this.webs.map(() => {
      const m = v.add(this.spider3())
      v.ticks.push(m.head.tick)
      return m
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const b of this.bee) if (b.path.length) {
      ctx.beginPath()
      ctx.moveTo(b.x, b.y)
      for (const q of b.path) ctx.lineTo(q.x, q.y)
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.setLineDash([1, 13])
      for (const [w, c] of [[9, C.ink], [6, PLAYER_COLOR[b.pl]]]) {
        ctx.lineWidth = w
        ctx.strokeStyle = c
        ctx.stroke()
      }
      ctx.setLineDash([])
    }
    this.flowers.forEach((f, i) => {
      const m = this.flowers3[i], k = f.full ? Math.min(1, (t - f.t) / 0.4) : 0.001
      m.rotation.y = Math.sin(t * 1.2 + i) * 0.12
      m.drop.scale.setScalar(Math.max(0.001, k * (1 + Math.sin(t * 4 + i) * 0.08)))
      m.drop.visible = f.full
      m.scale.setScalar(f.full ? 1 : 0.82)
    })
    PLAYERS.forEach(pl => {
      const b = this.bee[pl], m = this.bees3[pl], out = t - b.stun < STUN
      m.rotation.y = out ? t * 14 : b.a
      m.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(t * (out ? 8 : 45)) * 0.45) })
      m.head.look(0, -1)
      m.head.sad(out)
      m.scale.setScalar(1 + b.load * 0.05)
      v.at(m, b, out ? 4 : 20 + Math.sin(t * 6 + pl) * 4)
    })
    this.webs.forEach((s, i) => {
      const m = this.spiders3[i]
      m.head.look(0, 1)
      m.legs.forEach(p => { p.rotation.y = p.userData.s * (p.userData.i - 1.5) * 0.42 + Math.sin(t * 12 + p.userData.i * 2) * 0.16 })
      m.rotation.y = this.angle(s.pl)
      v.at(m, s)
    })
    v.draw(ctx)
    for (const b of this.bee) {
      // The nectar it carries, as drops around it.
      for (let i = 0; i < b.load; i++) {
        const a = t * 1.6 + (i / FULL) * Math.PI * 2
        circle(ctx, b.x + Math.cos(a) * 31, b.y + Math.sin(a) * 31, 6)
        ctx.fillStyle = '#FFE45C'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      if (b.load === FULL) label(ctx, 'Full!', b.x, b.y + (b.pl ? 44 : -44), 19, { angle: this.angle(b.pl), fill: C.yellow })
    }
    this.drawScore(ctx, this.score, 26, 24, 46)
    this.drawClock(ctx, Math.max(0, this.left), TIME, this.W - 34, 28, 19)
  }

  touchDown(id, x, y, pl) {
    if (this.draws[pl] || this.over) return
    const b = this.bee[pl]
    // A stroke near the bee or its path continues from the bee; anywhere else it flies straight there.
    this.draws[pl] = { id, x, y }
    b.path = [{ x, y }]
  }

  touchMove(id, x, y, pl) {
    const d = this.draws[pl]
    if (!d) return this.touchDown(id, x, y, pl)
    if (d.id !== id || Math.hypot(x - d.x, y - d.y) < 9) return
    const f = this.field, b = this.bee[pl]
    d.x = x
    d.y = y
    if (b.path.length < 140) b.path.push({ x: Math.max(f.x + 8, Math.min(f.x + f.w - 8, x)), y: Math.max(f.y + 8, Math.min(f.y + f.h - 8, y)) })
  }

  touchUp(id, x, y, pl) { if (this.draws[pl]?.id === id) this.draws[pl] = null }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    this.left -= dt
    this.crawl(dt)
    for (const f of this.flowers) if (!f.full && t - f.t > (f.big ? REGROW * 1.6 : REGROW)) Object.assign(f, { full: true, t })
    for (const b of this.bee) this.fly(b, dt)
    const [a, c] = this.bee, d = Math.hypot(a.x - c.x, a.y - c.y)
    if (d < R * 2 + 4 && t - a.safe > 1 && t - c.safe > 1) {
      a.safe = c.safe = t
      const ux = (c.x - a.x) / (d || 1), uy = (c.y - a.y) / (d || 1)
      Object.assign(a, { x: a.x - ux * 14, y: a.y - uy * 14 })
      Object.assign(c, { x: c.x + ux * 14, y: c.y + uy * 14 })
      this.spark((a.x + c.x) / 2, (a.y + c.y) / 2, 0.7, C.yellow)
      sfx('hit')
      buzz(20)
      if (a.load !== c.load) {
        const thief = a.load < c.load ? a : c, rich = thief === a ? c : a
        rich.load--
        thief.load++
        this.pop('Stolen!', { players: [thief.pl], size: 30, color: C.yellow, hold: 0.2 })
      }
    }
    if (this.left <= 0) this.finish(leader(this.score))
  }

  fly(b, dt) {
    const t = this.time
    if (t - b.stun < STUN) return
    let go = SPEED * (1 - b.load * 0.045) * dt
    while (go > 0 && b.path.length) {
      const q = b.path[0], d = Math.hypot(q.x - b.x, q.y - b.y)
      if (d > 0.5) {
        const a = Math.atan2(q.x - b.x, q.y - b.y) + Math.PI, turn = ((a - b.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI
        b.a += turn * Math.min(1, dt * 10)
      }
      if (d <= go) {
        b.x = q.x
        b.y = q.y
        b.path.shift()
        go -= d
      } else {
        b.x += ((q.x - b.x) / d) * go
        b.y += ((q.y - b.y) / d) * go
        go = 0
      }
    }
    for (const f of this.flowers) if (f.full && b.load < FULL && Math.hypot(f.x - b.x, f.y - b.y) < (f.big ? 32 : 25)) {
      f.full = false
      f.t = t
      b.load = Math.min(FULL, b.load + (f.big ? 2 : 1))
      this.spark(f.x, f.y, 0.4, '#FFE45C')
      sfx('note' + Math.min(3, b.load - 1))
      buzz(10)
    }
    const h = this.hive[b.pl]
    if (b.load && Math.hypot(h.x - b.x, h.y - b.y) < 50) {
      // A full load is worth one more.
      const n = b.load + (b.load === FULL ? 1 : 0)
      this.score[b.pl] += n
      this.pop(`+${n}`, { players: [b.pl], at: { x: this.W / 2, y: 120 }, size: 36, color: C.yellow, hold: 0.3 })
      this.confetti(h.x, h.y, ['#FFE45C', '#F0B64C', C.white], 8 + n * 3)
      b.load = 0
      sfx('cheer')
      buzz(22)
    }
    if (t - b.safe > 1.2) for (const s of this.webs) if (Math.hypot(s.x - b.x, s.y - b.y) < R + 17) {
      b.stun = t
      b.safe = t + STUN
      b.path = []
      this.pop(b.load ? 'Dropped it!' : 'Ouch!', { players: [b.pl], size: 32, color: C.red, hold: 0.3 })
      b.load = 0
      this.puff(b.x, b.y, '#FFE45C', 9, 8)
      this.shake(6)
      sfx('splat')
      buzz(36)
    }
  }
}
