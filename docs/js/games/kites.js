// Kite Fight: both kites share the sky. Drag to fly yours across the other string; three slashes and it snaps.
// First to three.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle } from '../draw.js'
import { THREE, View3D, outline, toon } from '../three-kit.js'

const WIN = 3, THREADS = 3, REACH = 1.75, FAST = 120, HOLD = 0.75, SIZE = 34

export class KiteFight extends Scene {
  get hint() { return 'Drag your kite across the other string' }

  build() {
    this.score = [0, 0]
    this.drag = [null, null]
    this.clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random() * this.w, y: (this.h * (i + 0.5)) / 5, s: 0.7 + Math.random() * 0.5 }))
    this.k = PLAYERS.map(pl => ({ pl }))
    this.launch()
    this.running = false
  }

  launch() {
    for (const k of this.k) {
      const p = this.sp(this.W / 2, this.H * 0.55, k.pl)
      Object.assign(k, { x: p.x, y: p.y, vx: 0, vy: 0, tx: p.x, ty: p.y, threads: THREADS, hitAt: -9, gone: null, tail: Array.from({ length: 8 }, (_, i) => ({ x: p.x, y: p.y + (k.pl ? -1 : 1) * i * 11 })) })
    }
    this.running = true
  }

  begin() { this.running = true }

  hand(pl) { return this.sp(this.W / 2, 26, pl) }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (const c of this.clouds) {
      ctx.fillStyle = 'rgba(255,255,255,0.32)'
      for (const [dx, dy, r] of [[-30, 6, 20], [0, 0, 28], [30, 6, 22], [8, 12, 24]]) {
        circle(ctx, c.x + dx * c.s, c.y + dy * c.s, r * c.s)
        ctx.fill()
      }
    }
    ctx.setLineDash([10, 12])
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.moveTo(0, this.midY)
    ctx.lineTo(this.w, this.midY)
    ctx.stroke()
    ctx.setLineDash([])
  }

  kite3(pl) {
    const g = new THREE.Group(), s = SIZE, quad = (pts, color) => {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3))
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, toon(color, { side: THREE.DoubleSide }))
      m.castShadow = true
      g.add(m)
    }
    const nose = [0, 0, -s * 1.1], tail = [0, 0, s * 1.35], l = [-s * 0.85, -3, -s * 0.2], r = [s * 0.85, -3, -s * 0.2], mid = [0, 9, -s * 0.2]
    const light = pl ? '#FF9AA6' : '#8FC0FF'
    quad([nose, l, mid], PLAYER_COLOR[pl])
    quad([mid, l, tail], light)
    quad([nose, mid, r], light)
    quad([mid, tail, r], PLAYER_COLOR[pl])
    // Dark frame: the edges and the two spars.
    const bar = (a, b, w = 2.6, c = C.ink) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, A.distanceTo(B), 8), toon(c))
      m.position.copy(A).add(B).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())
      g.add(m)
    }
    for (const [a, b] of [[nose, l], [l, tail], [tail, r], [r, nose]]) bar(a, b)
    bar(nose, mid, 1.6)
    bar(mid, tail, 1.6)
    bar(l, mid, 1.6)
    bar(mid, r, 1.6)
    // A face.
    const eye = (x, rad, c, y, z = -s * 0.12) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 14, 10), new THREE.MeshBasicMaterial({ color: c }))
      m.scale.y = 0.35
      m.position.set(x, y, z)
      g.add(m)
      return m
    }
    g.pupils = []
    for (const k of [-1, 1]) {
      const rim = outline(eye(k * 12, 8.4, '#FFFFFF', 9), [1.25, 1.25, 1.25])
      rim.renderOrder = 1
      g.pupils.push(eye(k * 12, 4.2, C.ink, 12.5))
    }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(6, 1.6, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: C.ink }))
    mouth.rotation.x = Math.PI / 2
    mouth.position.set(0, 10, 4)
    g.add(mouth)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.kites3 = PLAYERS.map(pl => v.add(this.kite3(pl)))
    return v
  }

  /** A point of the string, from 0 at the hand to 1 at the kite; it sags a little sideways with the wind. */
  line(k, u) {
    const a = this.hand(k.pl), sag = Math.sin(u * Math.PI) * 10 * Math.sin(this.time * 1.7 + k.pl * 2)
    return { x: a.x + (k.x - a.x) * u + sag, y: a.y + (k.y - a.y) * u }
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const k of this.k) {
      if (!k.gone) this.drawString(ctx, k, t)
      // The tail: bows on a ribbon.
      ctx.beginPath()
      ctx.moveTo(k.x, k.y)
      for (const p of k.tail) ctx.lineTo(p.x, p.y)
      ctx.lineJoin = ctx.lineCap = 'round'
      for (const [w, c] of [[7, C.ink], [3.5, '#FFFDF7']]) {
        ctx.lineWidth = w
        ctx.strokeStyle = c
        ctx.stroke()
      }
      k.tail.forEach((p, i) => {
        if (i < 3 || i % 2 === 0) return
        const q = k.tail[i - 1], a = Math.atan2(p.y - q.y, p.x - q.x) + Math.PI / 2
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        for (const s of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(s * 12, -7)
          ctx.lineTo(s * 12, 7)
          ctx.closePath()
          ctx.fillStyle = i % 4 === 1 ? C.yellow : PLAYER_COLOR[k.pl]
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        ctx.restore()
      })
    }
    PLAYERS.forEach(pl => {
      const k = this.k[pl], m = this.kites3[pl], age = k.gone === null ? 0 : t - k.gone
      const turn = k.gone === null ? Math.max(-0.7, Math.min(0.7, -k.vx * 0.0016 * (pl ? -1 : 1))) : age * 5
      m.rotation.set(Math.max(-0.35, Math.min(0.35, -k.vy * 0.0008)) * (pl ? -1 : 1), this.angle(pl) + turn, Math.sin(t * 3 + pl) * 0.08, 'YXZ')
      m.scale.setScalar(Math.max(0.15, 1 - age * 0.4) * (t - k.hitAt < 0.25 ? 1 + Math.sin((t - k.hitAt) * 40) * 0.1 : 1))
      const o = this.k[other(pl)], d = Math.hypot(o.x - k.x, o.y - k.y) || 1, s = pl ? -1 : 1
      m.pupils.forEach((e, i) => e.position.set((i ? 1 : -1) * 12 + ((o.x - k.x) / d) * 3.4 * s, 12.5, -SIZE * 0.12 + ((o.y - k.y) / d) * 3.4 * s))
      v.at(m, k, 26 + Math.sin(t * 2.4 + pl) * 4)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) this.drawSpool(ctx, pl)
    this.drawScore(ctx, this.score, 34, 24, 46)
  }

  drawString(ctx, k, t) {
    const hurt = t - k.hitAt < 0.5
    ctx.beginPath()
    for (let i = 0; i <= 14; i++) {
      const p = this.line(k, i / 14)
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
    }
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 3 + k.threads * 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 0.6 + k.threads * 1.5
    ctx.strokeStyle = hurt && Math.floor(t * 20) % 2 ? C.red : '#FFF6D8'
    ctx.stroke()
  }

  /** The spool in the hand, with a heart for every thread that still holds. */
  drawSpool(ctx, pl) {
    const p = this.hand(pl), k = this.k[pl]
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    ctx.beginPath()
    ctx.roundRect(-30, -13, 60, 30, 10)
    ctx.fillStyle = '#C98A4B'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (let i = 0; i < THREADS; i++) {
      circle(ctx, (i - 1) * 17, 2, 6.4)
      ctx.fillStyle = i < k.threads ? C.yellow : 'rgba(36,33,59,0.55)'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
    }
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    if (this.drag[pl]) return
    const k = this.k[pl]
    this.drag[pl] = { id, x, y, kx: k.tx, ky: k.ty }
  }

  touchMove(id, x, y, pl) {
    if (!this.drag[pl]) return this.touchDown(id, x, y, pl)
    const d = this.drag[pl], k = this.k[pl]
    if (d.id !== id) return
    const f = this.field, ax = d.kx + (x - d.x) * REACH, ay = d.ky + (y - d.y) * REACH
    k.tx = Math.max(f.x + 26, Math.min(f.x + f.w - 26, ax))
    k.ty = Math.max(f.y + 40, Math.min(f.y + f.h - 40, ay))
    // Past the edge the finger starts over, so turning back answers at once.
    d.kx += k.tx - ax
    d.ky += k.ty - ay
  }

  touchUp(id, x, y, pl) { if (this.drag[pl]?.id === id) this.drag[pl] = null }

  tick(dt) {
    const t = this.time
    for (const k of this.k) {
      if (k.gone !== null) {
        k.vx += Math.sin(t * 5) * 300 * dt
        k.x += k.vx * dt
        k.y += k.vy * dt
      } else {
        k.vx += ((k.tx - k.x) * 60 - k.vx * 9) * dt
        k.vy += ((k.ty - k.y) * 60 - k.vy * 9) * dt
        const v = Math.hypot(k.vx, k.vy)
        if (v > 620) {
          k.vx *= 620 / v
          k.vy *= 620 / v
        }
        k.x += k.vx * dt
        k.y += k.vy * dt
      }
      let px = k.x, py = k.y
      k.tail.forEach((p, i) => {
        p.x += Math.sin(t * 5 + i * 0.8 + k.pl * 2) * 14 * dt
        p.y += (k.pl ? -1 : 1) * 60 * dt
        const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy) || 1, gap = i ? 11 : SIZE * 0.95
        p.x = px + (dx / d) * gap
        p.y = py + (dy / d) * gap
        px = p.x
        py = p.y
      })
    }
    if (!this.running || this.over) return
    const cuts = PLAYERS.filter(pl => this.slashes(pl))
    for (const pl of cuts) this.cut(pl)
    const down = PLAYERS.filter(pl => this.k[pl].threads <= 0)
    if (!down.length) return
    this.running = false
    for (const pl of down) {
      const k = this.k[pl]
      k.gone = t
      k.vx = (Math.random() < 0.5 ? -1 : 1) * 130
      k.vy = (pl ? 1 : -1) * 60
    }
    if (down.length === 1) this.score[other(down[0])]++
    sfx('big')
    this.shake(8)
    for (const pl of PLAYERS) {
      const lost = down.includes(pl)
      this.pop(down.length === 2 ? 'Both snapped!' : lost ? 'Snapped!' : 'Cut!', { players: [pl], size: 42, color: lost ? C.red : C.yellow })
    }
    const w = PLAYERS.find(pl => this.score[pl] >= WIN)
    this.after(w !== undefined ? 0.6 : 1.6, () => (w !== undefined ? this.finish(w) : this.launch()))
  }

  /** Whether `pl`'s kite is slashing the other string now. */
  slashes(pl) {
    const k = this.k[pl], o = this.k[other(pl)]
    if (this.time - o.hitAt < HOLD || Math.hypot(k.vx, k.vy) < FAST) return false
    for (let i = 2; i <= 22; i++) {
      const u = i / 24, p = this.line(o, u), a = this.hand(o.pl)
      // Close to the hand and to the kite itself the string is safe.
      if (Math.hypot(p.x - a.x, p.y - a.y) < 60 || Math.hypot(p.x - o.x, p.y - o.y) < 30) continue
      if (Math.hypot(p.x - k.x, p.y - k.y) < SIZE * 0.72) {
        o.cutAt = p
        return true
      }
    }
    return false
  }

  cut(pl) {
    const o = this.k[other(pl)], p = o.cutAt
    o.threads--
    o.hitAt = this.time
    this.spark(p.x, p.y, 0.9, C.yellow)
    this.puff(p.x, p.y, '#FFF6D8', 8, 5)
    this.shake(4)
    sfx('hit')
    buzz(22)
    if (o.threads > 0) this.pop('Slash!', { players: [pl], size: 30, color: C.yellow, hold: 0.15 })
  }
}
