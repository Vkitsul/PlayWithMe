// Train Yard: the same trains come in for both. Tap the switches to send each one to the station of its color; they get
// faster and faster. Most trains home in 60 seconds.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, block, outline, toon } from '../three-kit.js'

const TIME = 60, COLORS = ['#FFC93D', '#37B26C', '#B884DC', '#FF8F3A'], DARK = ['#C9932A', '#1F7D48', '#7E4FB0', '#C9601F'], STATION = 62, LAST = 6

export class TrainYard extends Scene {
  get hint() { return 'Tap the switches · every train to its own color' }

  build() {
    const { W, H } = this, x4 = [0.13, 0.375, 0.625, 0.87].map(k => k * W), top = H - 8
    this.score = [0, 0]
    this.left = TIME
    this.sw = [{ x: W / 2, y: H * 0.74 }, { x: W * 0.25, y: H * 0.5 }, { x: W * 0.75, y: H * 0.5 }]
    const curve = (a, b) => {
      const pts = []
      for (let i = 0; i <= 24; i++) {
        const k = i / 24, u = 1 - k, m = (a.y + b.y) / 2
        pts.push({ x: u ** 3 * a.x + 3 * u * u * k * a.x + 3 * u * k * k * b.x + k ** 3 * b.x, y: u ** 3 * a.y + 3 * u * u * k * m + 3 * u * k * k * m + k ** 3 * b.y, d: 0 })
      }
      for (let i = 1; i < pts.length; i++) pts[i].d = pts[i - 1].d + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
      return { pts, len: pts[24].d }
    }
    const ends = x4.map(x => ({ x, y: STATION }))
    // Segments: 0 the way in, 1 and 2 to the lower switches, 3 to 6 to the stations.
    this.segs = [curve({ x: W / 2, y: top }, this.sw[0]), curve(this.sw[0], this.sw[1]), curve(this.sw[0], this.sw[2]), curve(this.sw[1], ends[0]), curve(this.sw[1], ends[1]), curve(this.sw[2], ends[2]), curve(this.sw[2], ends[3])]
    this.ends = ends
    this.set = PLAYERS.map(() => [0, 0, 0])
    this.trains = [[], []]
    this.deck = []
    this.sent = 0
    this.nextAt = 0.4
    this.age = 0
    this.flash = PLAYERS.map(() => ends.map(() => ({ t: -9, ok: true })))
    this.running = false
  }

  begin() { this.running = true }

  point(seg, d) {
    const { pts, len } = this.segs[seg], u = Math.max(0, Math.min(len, d))
    for (let i = 1; i < pts.length; i++) if (u <= pts[i].d) {
      const a = pts[i - 1], b = pts[i], k = (u - a.d) / (b.d - a.d || 1)
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: Math.atan2(b.x - a.x, -(b.y - a.y)) }
    }
    return { ...pts[24], a: 0 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'railway')
    for (const pl of PLAYERS) {
      const trace = (seg, f) => {
        ctx.beginPath()
        this.segs[seg].pts.forEach(p => {
          const q = this.sp(p.x, p.y, pl)
          f(q)
        })
      }
      ctx.lineCap = 'round'
      for (const [w, style] of [[34, 'rgba(120,90,50,0.32)'], [28, '#D9C08E']]) for (let s = 0; s < 7; s++) {
        trace(s, q => ctx.lineTo(q.x, q.y))
        ctx.lineWidth = w
        ctx.strokeStyle = style
        ctx.stroke()
      }
      ctx.lineCap = 'butt'
      for (let s = 0; s < 7; s++) {
        // Sleepers, then two rails.
        for (let d = 4; d < this.segs[s].len; d += 13) {
          const p = this.point(s, d), q = this.sp(p.x, p.y, pl)
          ctx.save()
          ctx.translate(q.x, q.y)
          ctx.rotate(this.angle(pl) - p.a)
          box(ctx, -13, -2.6, 26, 5.2, '#8A5A33', { stroke: C.ink, line: 1.6, r: 1.5 })
          ctx.restore()
        }
        for (const k of [-1, 1]) for (const [w, style] of [[5, C.ink], [2.4, '#DDE4F0']]) {
          ctx.beginPath()
          for (let d = 0; d <= this.segs[s].len; d += 4) {
            const p = this.point(s, d), q = this.sp(p.x + Math.cos(p.a) * 7 * k, p.y + Math.sin(p.a) * 7 * k, pl)
            ctx.lineTo(q.x, q.y)
          }
          ctx.lineWidth = w
          ctx.strokeStyle = style
          ctx.stroke()
        }
      }
    }
    box(ctx, -10, this.midY - 14, this.w + 20, 28, '#7FB35A', { stroke: C.ink, line: 4 })
    for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2, this.H - 4, pl)
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      circle(ctx, 0, 0, 25)
      ctx.fillStyle = C.ink
      ctx.fill()
      ctx.restore()
    }
  }

  train3(i) {
    const g = new THREE.Group(), color = COLORS[i], put = (geo, c, x, y, z, grow = [1.12, 1.12, 1.12]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const base = block('#3B3F5C', 22, 6, 50)
    base.position.y = 4
    const cab = block(color, 24, 22, 20)
    cab.position.set(0, 8, 14)
    const roof = block(DARK[i], 28, 5, 24)
    roof.position.set(0, 29, 14)
    g.add(base, cab, roof)
    put(new THREE.CylinderGeometry(10, 10, 28, 22), color, 0, 17, -9, [1.14, 1.06, 1.14]).rotation.x = Math.PI / 2
    put(new THREE.CylinderGeometry(6, 4, 11, 16), '#3B3F5C', 0, 30, -14, [1.2, 1.12, 1.2])
    put(new THREE.SphereGeometry(4.5, 14, 10), '#FFE08A', 0, 27, -1, [1.2, 1.2, 1.2])
    for (const k of [-1, 1]) {
      for (const z of [-15, 0, 15]) put(new THREE.CylinderGeometry(6, 6, 4, 16), '#E6ECF6', k * 13, 6, z, [1.16, 1.2, 1.16]).rotation.z = Math.PI / 2
      const eye = new THREE.Mesh(new THREE.SphereGeometry(4.2, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })), dot = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * 4.6, 24, -20)
      dot.position.set(k * 4.6, 26.5, -22)
      g.add(eye, dot)
    }
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.trains3 = new Pieces(v, i => this.train3(i))
    for (const pl of PLAYERS) this.ends.forEach((e, i) => {
      const g = new THREE.Group(), house = block('#FFF3DE', 56, 26, 30)
      const lean = new THREE.Group()
      const r = outline(new THREE.Mesh(new THREE.ConeGeometry(27, 22, 4), toon(COLORS[i])), [1.1, 1.1, 1.1])
      r.rotation.y = Math.PI / 4
      r.position.y = 37
      r.castShadow = true
      lean.scale.set(1.5, 1, 0.9)
      lean.add(r)
      const clock = outline(new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 3, 20), toon('#FFFDF7')), [1.16, 1.2, 1.16])
      clock.position.set(0, 42, 14)
      clock.rotation.x = 0.5
      const ridge = block(DARK[i], 44, 6, 6), chimney = block('#8A5A33', 9, 16, 9)
      ridge.position.set(0, 44, 0)
      chimney.position.set(-20, 36, 10)
      g.add(house, lean, clock, ridge, chimney)
      g.rotation.y = this.angle(pl)
      v.at(v.add(g), this.sp(e.x, STATION - 26, pl))
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) this.sw.forEach((s, i) => {
      // The way that is open now lights up.
      const seg = 1 + i * 2 + this.set[pl][i], c = this.sp(s.x, s.y, pl)
      ctx.beginPath()
      for (let d = 0; d < Math.min(54, this.segs[seg].len); d += 4) {
        const p = this.point(seg, d), q = this.sp(p.x, p.y, pl)
        ctx.lineTo(q.x, q.y)
      }
      ctx.lineCap = 'round'
      ctx.lineWidth = 11
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.stroke()
      ctx.lineWidth = 5
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
      circle(ctx, c.x, c.y + 3, 19)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, c.x, c.y, 18)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const e = this.point(seg, 40)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(this.angle(pl) + Math.atan2(e.x - s.x, e.y - s.y))
      ctx.beginPath()
      for (const [ax, ay] of [[0, -13], [9, -2], [4, -2], [4, 11], [-4, 11], [-4, -2], [-9, -2]]) ctx.lineTo(ax, ay)
      ctx.closePath()
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.restore()
    })
    this.trains3.begin()
    for (const pl of PLAYERS) for (const tr of this.trains[pl]) {
      const p = this.point(tr.seg, tr.d), q = this.sp(p.x, p.y, pl), k = tr.end ? (t - tr.end) / 0.4 : 0, grow = Math.min(1, (t - tr.t0) / 0.3)
      const m = this.trains3.put(tr.color, q, tr.end ? (tr.ok ? -k * 10 : Math.sin(k * Math.PI) * 40) : Math.abs(Math.sin(t * 14 + tr.n)) * 1.5, Math.max(0.01, grow * (1 - Math.max(0, k) * (tr.ok ? 0.7 : 0.9))) * 1.12)
      // The nose points the way it goes.
      m.rotation.y = this.angle(pl) + Math.PI + p.a + (tr.end && !tr.ok ? k * 9 : 0)
      if (!tr.end && Math.random() < 0.05) this.puff(q.x, q.y, 'rgba(255,255,255,0.85)', 5, 1)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      this.ends.forEach((e, i) => {
        const f = this.flash[pl][i], age = t - f.t
        if (age > 0.6) return
        const q = this.sp(e.x, STATION + 4 + age * 26, pl)
        label(ctx, f.ok ? '+1' : '✕', q.x, q.y, 30, { angle: this.angle(pl), fill: f.ok ? C.yellow : C.red, alpha: 1 - age / 0.6 })
      })
      // The next train waiting in the tunnel.
      const n = this.deck[this.sent]
      if (n !== undefined && this.running) {
        const q = this.sp(this.W / 2 + 44, this.H - 30, pl)
        circle(ctx, q.x, q.y, 10)
        ctx.fillStyle = COLORS[n]
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    }
    this.drawScore(ctx, this.score, this.H - 34, 22, 42)
    this.drawClock(ctx, this.left, TIME, this.W - 28, this.H - 34)
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), d = this.sw.map(s => Math.hypot(s.x - l.x, s.y - l.y)), i = d.indexOf(Math.min(...d))
    if (d[i] > 62) return
    this.set[pl][i] ^= 1
    const c = this.sp(this.sw[i].x, this.sw[i].y, pl)
    this.spark(c.x, c.y, 0.35, C.white)
    sfx('tick')
    buzz(10)
  }

  /** How fast the trains run and how close together they come. */
  get speed() { return 92 + Math.min(1, this.age / TIME) * 88 }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    this.left -= dt
    this.age += dt
    this.nextAt -= dt
    while (this.deck.length <= this.sent + 2) this.deck.push(Math.floor(Math.random() * 4))
    if (this.nextAt <= 0 && this.left > LAST) {
      for (const pl of PLAYERS) this.trains[pl].push({ color: this.deck[this.sent], seg: 0, d: 0, t0: t, n: this.sent, end: 0 })
      this.sent++
      this.nextAt = 2.5 - Math.min(1, this.age / TIME) * 1.35
    }
    for (const pl of PLAYERS) {
      for (const tr of this.trains[pl]) {
        if (tr.end) continue
        tr.d += this.speed * dt
        const len = this.segs[tr.seg].len
        if (tr.d < len) continue
        if (tr.seg < 3) {
          // The switch decides at the moment the train reaches it.
          tr.d -= len
          tr.seg = 1 + tr.seg * 2 + this.set[pl][tr.seg]
        } else this.arrive(pl, tr)
      }
      this.trains[pl] = this.trains[pl].filter(tr => !tr.end || t - tr.end < 0.4)
    }
    if (this.left <= 0) {
      this.left = 0
      this.finish(leader(this.score))
    }
  }

  arrive(pl, tr) {
    const i = tr.seg - 3, q = this.sp(this.ends[i].x, STATION, pl)
    tr.end = this.time
    tr.ok = tr.color === i
    this.flash[pl][i] = { t: this.time, ok: tr.ok }
    if (tr.ok) {
      this.score[pl]++
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], COLORS[i], C.white], 12)
      buzz(14)
    } else {
      this.puff(q.x, q.y, '#5A5675', 14, 7)
      this.shake(4)
      sfx('hit')
      buzz(28)
    }
  }
}
