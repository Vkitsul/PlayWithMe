// Rowing Race: two oars, two thumbs. The left oar turns the boat right, the right oar left, both go straight. Around
// the rocks, through the stars, first to the finish.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { THREE, View3D, Pieces, blob, outline, toon } from '../three-kit.js'

const LENGTH = 6400, BOAT_Y = 108, STROKE = 0.3, PUSH = 46, TURN = 0.2, DRAG = 0.85, BANK = 26
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class RowingRace extends Scene {
  get hint() { return 'Left side, left oar · right side, right oar · mind the rocks' }

  build() {
    const { W } = this
    this.p = PLAYERS.map(() => ({ x: W / 2, d: 0, v: 0, a: 0, oars: [-9, -9], hit: -9, got: new Set(), wake: [] }))
    this.items = []
    for (let d = 520; d < LENGTH - 250; d += 235) {
      const x = W * (0.16 + Math.random() * 0.68), star = W * (0.16 + Math.random() * 0.68)
      this.items.push({ kind: Math.random() < 0.7 ? 'rock' : 'log', d, x })
      if (Math.random() < 0.6) this.items.push({ kind: 'star', d: d + 118, x: star })
    }
    for (let d = -100; d < LENGTH + 700; d += 70) for (const x of [2, W - 2]) if (Math.random() < 0.8) this.items.push({ kind: Math.random() < 0.6 ? 'reed' : 'bush', d: d + Math.random() * 40, x, soft: true })
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    ctx.fillStyle = '#49B6E8'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  yOf(p, d) { return BOAT_Y + d - p.d }

  boat3(pl) {
    const g = new THREE.Group(), wood = '#C98A4B'
    const s = new THREE.Shape()
    s.moveTo(0, -46)
    s.bezierCurveTo(26, -28, 26, 22, 17, 40)
    s.lineTo(-17, 40)
    s.bezierCurveTo(-26, 22, -26, -28, 0, -46)
    const hull = outline(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 13, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 }), toon(wood)), [1.07, 1.05, 1.15])
    hull.rotation.x = Math.PI / 2
    hull.position.y = 15
    hull.castShadow = true
    const floor = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), toon('#8A5A33'))
    floor.rotation.x = Math.PI / 2
    floor.scale.set(0.78, 0.82, 1)
    floor.position.y = 18.4
    const band = outline(new THREE.Mesh(new THREE.BoxGeometry(44, 4, 9), toon(PLAYER_COLOR[pl])), [1.06, 1.5, 1.3])
    band.position.set(0, 18, 26)
    g.add(hull, floor, band)
    const m = blob(PLAYER_COLOR[pl], 18, 0)
    m.position.set(0, 17, 2)
    g.add(m)
    g.blob = m
    g.oars = [-1, 1].map(k => {
      const oar = new THREE.Group()
      const stick = outline(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 50, 10), toon('#F2D9A8')), [1.6, 1.03, 1.6])
      stick.rotation.z = Math.PI / 2
      stick.position.x = k * 22
      const blade = outline(new THREE.Mesh(new THREE.BoxGeometry(20, 4, 13), toon(PLAYER_COLOR[pl])), [1.16, 1.8, 1.24])
      blade.position.x = k * 52
      oar.add(stick, blade)
      oar.position.set(k * 18, 22, 4)
      g.add(oar)
      return oar
    })
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.boats3 = PLAYERS.map(pl => {
      const b = v.add(this.boat3(pl))
      v.ticks.push(b.blob.tick)
      return b
    })
    this.pool3 = new Pieces(v, kind => {
      const g = new THREE.Group()
      const part = (geo, color, x, y, z, grow = [1.1, 1.1, 1.1]) => {
        const m = outline(new THREE.Mesh(geo, toon(color)), grow)
        m.position.set(x, y, z)
        m.castShadow = true
        g.add(m)
        return m
      }
      if (kind === 'rock') {
        part(new THREE.IcosahedronGeometry(24, 1), '#98A0B5', 0, 4, 0, [1.07, 1.07, 1.07])
        part(new THREE.IcosahedronGeometry(13, 1), '#B4BBCC', -18, 2, 12)
        part(new THREE.SphereGeometry(9, 14, 10), '#6CBF5A', 4, 24, -4).scale.y = 0.4
      } else if (kind === 'log') {
        const log = part(new THREE.CylinderGeometry(11, 11, 66, 18), '#A4683A', 0, 6, 0, [1.12, 1.04, 1.12])
        log.rotation.z = Math.PI / 2
        for (const k of [-1, 1]) {
          const end = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 1, 18), toon('#F0C88E'))
          end.rotation.z = Math.PI / 2
          end.position.set(k * 33.6, 6, 0)
          g.add(end)
        }
      } else if (kind === 'star') {
        const s = new THREE.Shape()
        for (let i = 0; i < 10; i++) s[i ? 'lineTo' : 'moveTo'](Math.sin(i * Math.PI / 5) * (i % 2 ? 9 : 18), -Math.cos(i * Math.PI / 5) * (i % 2 ? 9 : 18))
        const m = part(new THREE.ExtrudeGeometry(s, { depth: 5, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 }), '#FFC93D', 0, 14, 0, [1.14, 1.14, 1.4])
        m.rotation.x = Math.PI / 2
      } else if (kind === 'reed') {
        for (const [x, z, h] of [[0, 0, 34], [9, 5, 26], [-8, 4, 28]]) {
          part(new THREE.CylinderGeometry(1.8, 2.2, h, 8), '#4FA356', x, h / 2, z, [1.7, 1.04, 1.7]).rotation.x = -0.4
          part(new THREE.CapsuleGeometry(4, 9, 4, 10), '#8A5A33', x, h, z - h * 0.2, [1.3, 1.1, 1.3]).rotation.x = -0.4
        }
      } else {
        for (const [x, z, r] of [[0, 0, 18], [14, 10, 13], [-12, 11, 14]]) part(new THREE.SphereGeometry(r, 16, 12), '#4FAE57', x, r * 0.5, z, [1.1, 1.1, 1.1])
        for (const [x, z] of [[-4, -6], [8, 4]]) part(new THREE.SphereGeometry(3.6, 10, 8), '#FF8FB5', x, 17, z, [1.25, 1.25, 1.25])
      }
      return g
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, { W, H, field: f } = this
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, pl ? 0 : this.midY, this.w, this.h / 2)
      ctx.clip()
      this.local(ctx, pl, () => {
        ctx.fillStyle = '#49B6E8'
        ctx.fillRect(-20, -f.y - 10, W + 40, H + f.y + 20)
        // The current.
        for (let i = 0; i < 30; i++) {
          const span = H + 160, y = ((((i * 127 - p.d * 1.0) % span) + span) % span) - 100, x = (i * 89) % W
          seg(ctx, x, y, x + 14 + (i % 4) * 8, y, i % 3 ? 'rgba(255,255,255,0.28)' : 'rgba(20,90,170,0.2)', 4)
        }
        // Banks with a foamy edge.
        for (const s of [0, 1]) for (const [inset, fill] of [[6, 'rgba(255,255,255,0.75)'], [0, C.ink], [-4, '#E9D198'], [-12, '#79C75C']]) {
          ctx.beginPath()
          const edge = y => BANK * 0.55 + inset + Math.sin((y + p.d) * 0.022 + s * 2) * 5
          ctx.moveTo(s ? W + 30 : -30, -f.y - 20)
          for (let y = -f.y - 20; y <= H + 10; y += 10) ctx.lineTo(s ? W - edge(y) : edge(y), y)
          ctx.lineTo(s ? W + 30 : -30, H + 10)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
        }
        for (const [d, end] of [[60, 0], [LENGTH, 1]]) {
          const y = this.yOf(p, d)
          if (y < -90 || y > H + 40) continue
          for (let x = 0, i = 0; x < W; x += 16, i++) for (const row of [0, 1]) box(ctx, x, y + row * 16, 16, 16, end ? ((i + row) % 2 ? C.ink : '#FFFFFF') : (i + row) % 2 ? PLAYER_COLOR[pl] : '#FFFFFF')
        }
        // The wake.
        p.wake.forEach(q => {
          const k = (t - q.t0) / 1.4
          if (k > 1) return
          ctx.globalAlpha = 0.6 * (1 - k)
          ctx.lineWidth = 3
          ctx.strokeStyle = C.white
          circle(ctx, q.x, this.yOf(p, q.d), q.r + k * 16)
          ctx.stroke()
          ctx.globalAlpha = 1
        })
      })
      ctx.restore()
    }
    this.pool3.begin()
    for (const pl of PLAYERS) {
      const p = this.p[pl], turn = this.angle(pl)
      this.items.forEach((it, i) => {
        const y = this.yOf(p, it.d)
        if (y < -f.y - 40 || y > H - 10 || (it.kind === 'star' && p.got.has(i))) return
        const m = this.pool3.put(it.kind, this.sp(it.x, y, pl), it.kind === 'star' ? 4 + Math.sin(t * 4 + i) * 4 : it.kind === 'log' ? Math.sin(t * 2 + i) * 2 : 0, clamp((H - 10 - y) / 50, 0.01, 1))
        m.rotation.y = turn + (it.kind === 'star' ? t * 2 : it.soft ? 0 : (i % 5) * 0.13 - 0.26)
      })
      const m = this.boats3[pl], jolt = t - p.hit < 0.5 ? Math.sin((t - p.hit) * 34) * (1 - (t - p.hit) / 0.5) : 0
      v.at(m, this.sp(p.x, BOAT_Y, pl), Math.sin(t * 3 + pl) * 1.5)
      m.rotation.y = turn - p.a
      m.rotation.z = jolt * 0.35
      m.blob.look(0, -1)
      m.oars.forEach((oar, i) => {
        const k = clamp((t - p.oars[i]) / STROKE, 0, 1), s = i ? 1 : -1
        // Dip and pull back, then lift forward.
        oar.rotation.y = s * (k < 1 ? Math.cos(k * Math.PI * 2 - Math.PI * 0.2) * 0.6 : 0.35)
        oar.rotation.z = s * (k < 0.5 ? -0.28 : 0.12)
      })
    }
    v.draw(ctx)
    box(ctx, 0, this.midY - 3, this.w, 6, C.ink)
    for (const pl of PLAYERS) {
      for (const i of [0, 1]) {
        const q = this.sp(this.W * (i ? 0.84 : 0.16), 34, pl), ready = t - this.p[pl].oars[i] >= STROKE
        circle(ctx, q.x, q.y, 31)
        ctx.globalAlpha = ready ? 0.85 : 0.4
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl) + (i ? -0.6 : 0.6))
        seg(ctx, 0, -13, 0, 15, C.white, 4)
        box(ctx, -7, -21, 14, 19, C.white, { r: 5 })
        ctx.restore()
      }
      this.local(ctx, pl, () => {
        const x = W / 2, w = W * 0.44
        seg(ctx, x - w / 2, 10, x + w / 2, 10, C.ink, 11)
        seg(ctx, x - w / 2, 10, x + w / 2, 10, '#FFFFFF', 6)
        for (const who of [other(pl), pl]) {
          circle(ctx, x - w / 2 + w * clamp(this.p[who].d / LENGTH, 0, 1), 10, who === pl ? 10 : 8)
          ctx.fillStyle = PLAYER_COLOR[who]
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
      })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.running) return
    const p = this.p[pl], i = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1
    if (this.time - p.oars[i] < STROKE) return
    p.oars[i] = this.time
    p.v += PUSH
    p.a = clamp(p.a + (i ? -TURN : TURN), -1, 1)
    p.wake.push({ x: p.x + (i ? 46 : -46), d: p.d - 10, r: 5, t0: this.time })
    sfx('splash')
    buzz(6)
  }

  tick(dt) {
    if (!this.running) return
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      p.v *= Math.exp(-DRAG * dt)
      p.a *= Math.exp(-0.5 * dt)
      p.x += Math.sin(p.a) * p.v * dt
      p.d += Math.cos(p.a) * p.v * dt
      if (p.d < 0) {
        p.d = 0
        p.v = Math.max(0, p.v)
      }
      if (p.v > 60 && this.time - (p.lastWake ?? 0) > 0.16) {
        p.lastWake = this.time
        p.wake.push({ x: p.x, d: p.d - 40, r: 4, t0: this.time })
      }
      p.wake = p.wake.filter(q => this.time - q.t0 < 1.4)
      const lo = BANK + 20, hi = this.W - BANK - 20
      if (p.x < lo || p.x > hi) {
        p.x = clamp(p.x, lo, hi)
        if (Math.abs(p.a) > 0.25 && p.v > 90) this.bump3(pl, 0.75)
        p.a = (p.x === lo ? 1 : -1) * 0.18
      }
      this.items.forEach((it, i) => {
        if (it.soft || p.got.has(i) || Math.abs(it.d - p.d) > 70) return
        const dx = p.x - it.x, dy = p.d - it.d
        if (it.kind === 'star') {
          if (Math.hypot(dx, dy) < 46) {
            p.got.add(i)
            p.v += 90
            const q = this.sp(p.x, BOAT_Y, pl)
            this.spark(q.x, q.y, 1.3, C.yellow)
            this.pop('Boost!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.72 }, size: 30, color: C.yellow, hold: 0.15 })
            sfx('pop')
          }
          return
        }
        const rx = it.kind === 'log' ? 50 : 42, ry = it.kind === 'log' ? 46 : 58
        if ((dx / rx) ** 2 + (dy / ry) ** 2 > 1) return
        // Pushed off to the nearest side, so nobody gets stuck behind a rock.
        p.x = clamp(p.x + (dx < 0 ? -1 : 1) * 190 * dt, lo, hi)
        if (p.v > 0 && dy < 0) {
          if (p.v > 50) this.bump3(pl, 0.4)
          p.d = it.d - ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2))
          p.v = Math.min(p.v, 40)
          p.a += (dx < 0 ? -1 : 1) * 0.25 * dt * 8
        }
      })
      if (p.d >= LENGTH) {
        this.running = false
        const q = this.sp(p.x, BOAT_Y, pl)
        this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
        this.pop('Finish!', { players: [pl], size: 52, color: C.yellow, hold: 1 })
        return this.finish(pl)
      }
    }
  }

  bump3(pl, keep) {
    const p = this.p[pl], q = this.sp(p.x, BOAT_Y + 40, pl)
    if (this.time - p.hit < 0.4) return
    p.hit = this.time
    p.v *= keep
    this.puff(q.x, q.y, '#E4F7FF', 12, 6)
    this.pop('Bonk!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.72 }, size: 32, color: C.red, hold: 0.15 })
    sfx('big')
    buzz(30)
  }
}
