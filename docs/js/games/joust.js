// Joust: both knights gallop; keep your swaying lance on the other shield by dragging. The middle is worth 3.
// First to 9 points.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, seg } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'

const WIN = 9, RUN = 3.4, LAST = 8, RINGS = [0.2, 0.55, 1]

export class Joust extends Scene {
  get hint() { return 'Drag to keep your lance on the shield as you gallop' }

  build() {
    this.score = [0, 0]
    this.sr = Math.min(this.W * 0.3, (this.H - 130) * 0.42)
    this.center = { x: this.W / 2, y: 22 + this.sr }
    this.p = PLAYERS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, ids: new Map(), got: null }))
    this.round = 0
    this.state = 'wait'
  }

  begin() { this.next() }

  next() {
    this.state = 'run'
    this.t0 = this.time
    this.round++
    this.seedA = Math.random() * 9
    for (const p of this.p) {
      const a = Math.random() * Math.PI * 2
      Object.assign(p, { x: Math.cos(a) * this.sr * 0.8, y: Math.sin(a) * this.sr * 0.8, vx: 0, vy: 0, got: null })
    }
    sfx('go')
  }

  /** How far into the gallop, from 0 to 1 (the meeting). */
  get k() { return this.state === 'wait' ? 0 : Math.min(1, (this.time - this.t0) / RUN) }

  get crowd() { return [[44, this.W]] }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    box(ctx, -10, this.midY - 62, this.w + 20, 124, '#E6C48A', { stroke: C.ink, line: 4 })
    for (let i = 0; i < 40; i++) {
      const x = (i * 83) % this.w, y = this.midY - 52 + ((i * 47) % 104)
      seg(ctx, x, y, x + 9, y, 'rgba(140,90,30,0.25)', 3)
    }
    // The tilt: a striped fence between the two lanes.
    box(ctx, -10, this.midY - 6, this.w + 20, 12, C.white, { stroke: C.ink, line: 3 })
    for (let x = 0, i = 0; x < this.w; x += 22, i++) if (i % 2) box(ctx, x, this.midY - 4, 22, 8, '#A86BF0')
  }

  knight3(pl) {
    const g = new THREE.Group(), color = PLAYER_COLOR[pl]
    const part = (geo, c, x, y, z, grow = [1.1, 1.1, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const body = part(new THREE.SphereGeometry(17, 20, 14), '#B4773F', -2, 16, 0)
    body.scale.set(1.75, 0.9, 1)
    const cloth = part(new THREE.SphereGeometry(18, 20, 14), color, -8, 17, 0, [1.06, 1.06, 1.06])
    cloth.scale.set(0.95, 0.9, 1.05)
    part(new THREE.SphereGeometry(11, 18, 12), '#B4773F', 30, 24, 0).scale.set(1.35, 0.9, 0.85)
    part(new THREE.SphereGeometry(7, 14, 10), '#E3B98A', 41, 22, 0)
    for (const k of [-1, 1]) {
      part(new THREE.ConeGeometry(4, 10, 8), '#B4773F', 22, 32, k * 7)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(33, 32, k * 6)
      g.add(eye)
    }
    for (let i = 0; i < 4; i++) part(new THREE.SphereGeometry(5, 10, 8), '#5C3A20', 22 - i * 5, 32 - i * 1.5, 0)
    part(new THREE.SphereGeometry(6, 10, 8), '#5C3A20', -36, 18, 0).scale.set(1.5, 0.8, 0.8)
    const rider = blob(color, 15, -Math.PI / 2)
    rider.position.set(-8, 24, 0)
    rider.look(1, 0)
    g.add(rider)
    const helmet = part(new THREE.SphereGeometry(13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#C9D2E0', -15, 46, 0)
    helmet.rotation.z = 0.5
    const lance = new THREE.Group()
    for (let i = 0; i < 6; i++) {
      const m = outline(new THREE.Mesh(new THREE.CylinderGeometry(3.4 - i * 0.35, 3.8 - i * 0.35, 13, 10), toon(i % 2 ? '#FFFDF7' : color)), [1.35, 1, 1.35])
      m.rotation.z = -Math.PI / 2
      m.position.x = i * 12.5
      lance.add(m)
    }
    lance.position.set(2, 40, -14)
    g.add(lance)
    g.tick = rider.tick
    g.lance = lance
    g.rider = rider
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.knights3 = PLAYERS.map(pl => v.add(this.knight3(pl)))
    return v
  }

  /** The opponent's shield, big, with rings; drawn in 2D where the finger works. */
  shield(ctx, pl) {
    const r = this.sr, foe = PLAYER_COLOR[other(pl)], path = k => {
      ctx.beginPath()
      ctx.arc(0, 0, r * k, 0, Math.PI * 2)
    }
    path(1.1)
    ctx.fillStyle = C.ink
    ctx.fill()
    path(1.06)
    ctx.fillStyle = '#C9D2E0'
    ctx.fill()
    for (let i = 0; i < 12; i++) {
      circle(ctx, Math.cos(i * Math.PI / 6) * r * 1.02, Math.sin(i * Math.PI / 6) * r * 1.02, 3)
      ctx.fillStyle = '#7F8AA0'
      ctx.fill()
    }
    for (const [k, fill] of [[RINGS[2] * 0.97, foe], [RINGS[1], '#FFFDF7'], [RINGS[0], '#FFC93D']]) {
      path(k)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.5, -r * 0.62, r * 0.22, r * 0.09, -0.7, 0, Math.PI * 2)
    ctx.fill()
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, k = this.k, after = this.state === 'show' ? t - this.met : 0
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.knights3[pl]
      // Each gallops from their left; they meet in the middle and ride past.
      const e = k < 1 ? k * k * (1.6 - 0.6 * k) : 1 + Math.min(1, after * 0.75)
      const lx = -40 + e * (this.W / 2 + 12), hop = this.state === 'wait' ? 0 : Math.abs(Math.sin(t * 13 + pl)) * 9
      const beaten = this.state === 'show' && (this.p[other(pl)].got ?? 0) >= 3
      v.at(m, this.sp(lx, this.H - 34, pl), hop)
      m.rotation.y = this.angle(pl)
      m.rotation.z = this.state === 'wait' ? 0 : Math.sin(t * 13 + pl) * 0.07
      m.rider.position.y = 24 + (beaten && after < 1 ? Math.sin(after * Math.PI) * 80 : 0)
      m.rider.rotation.z = beaten && after < 1 ? after * 12 : 0
      m.lance.rotation.y = -0.12
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], c = this.sp(this.center.x, this.center.y, pl), s = this.sv(p.x, p.y, pl), hit = this.state === 'show' && p.got !== null && after < 0.4
      ctx.save()
      ctx.translate(c.x + (hit ? Math.sin(after * 60) * 6 * (1 - after / 0.4) : 0), c.y)
      ctx.rotate(this.angle(pl))
      this.shield(ctx, pl)
      ctx.restore()
      if (this.state === 'wait') continue
      // The lance tip, with a shaft that comes from the player's corner.
      const tip = { x: c.x + s.x, y: c.y + s.y }, from = this.sp(this.W + 20, -70, pl)
      ctx.lineCap = 'round'
      for (const [w, col] of [[22, C.ink], [15, '#FFFDF7']]) {
        ctx.beginPath()
        ctx.moveTo(from.x, from.y)
        ctx.lineTo(tip.x, tip.y)
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      ctx.setLineDash([16, 22])
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(tip.x, tip.y)
      ctx.lineWidth = 15
      ctx.lineCap = 'butt'
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
      ctx.setLineDash([])
      const d = Math.hypot(p.x, p.y) / this.sr, good = d < RINGS[0]
      circle(ctx, tip.x, tip.y, 13)
      ctx.fillStyle = good ? C.yellow : C.white
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (this.state === 'run') {
        // Time left until they meet.
        const q = this.sp(this.W / 2, 8, pl), w = this.W * 0.6
        box(ctx, q.x - w / 2, q.y - 5, w, 10, 'rgba(36,33,59,0.6)', { r: 5 })
        box(ctx, pl ? q.x + w / 2 - w * k : q.x - w / 2, q.y - 4, Math.max(8, w * k), 8, k > 0.8 ? C.red : C.yellow, { r: 4 })
      }
    }
    this.drawScore(ctx, this.score, this.H - 88, 22, 46)
  }

  touchDown(id, x, y, pl) { this.p[pl].ids.set(id, { x, y }) }

  touchMove(id, x, y, pl) {
    const p = this.p[pl], was = p.ids.get(id)
    p.ids.set(id, { x, y })
    if (!was || this.state !== 'run') return
    const d = this.sv(x - was.x, y - was.y, pl)
    p.x += d.x * 1.15
    p.y += d.y * 1.15
    this.keep(p)
  }

  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  keep(p) {
    const l = Math.hypot(p.x, p.y), max = this.sr * 1.35
    if (l > max) {
      p.x *= max / l
      p.y *= max / l
    }
  }

  tick(dt) {
    if (this.state !== 'run') return
    const t = this.time, k = this.k
    // The gallop shakes both lances the same way, harder and harder.
    const force = 190 + 250 * k + Math.min(160, this.round * 16)
    const ax = Math.sin(t * 2.3 + this.seedA) + Math.sin(t * 4.1 + this.seedA * 3) * 0.7, ay = Math.cos(t * 2.7 + this.seedA * 2) + Math.sin(t * 5 + this.seedA) * 0.6
    for (const p of this.p) {
      p.vx += (ax * force - p.vx * 2.2) * dt
      p.vy += (ay * force - p.vy * 2.2) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      this.keep(p)
    }
    if (k >= 1) this.meet()
  }

  meet() {
    this.state = 'show'
    this.met = this.time
    this.shake(8)
    sfx('big')
    this.spark(this.w / 2, this.midY, 1.4, C.yellow)
    for (const pl of PLAYERS) {
      const p = this.p[pl], d = Math.hypot(p.x, p.y) / this.sr, n = RINGS.findIndex(r => d < r)
      p.got = n < 0 ? 0 : 3 - n
      this.score[pl] += p.got
      const at = { x: this.W / 2, y: this.center.y + this.sr + 30 }
      if (p.got) {
        const q = this.sp(this.center.x + p.x, this.center.y + p.y, pl)
        this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 8 + p.got * 8)
      }
      this.pop(p.got === 3 ? 'Bullseye! +3' : p.got ? `+${p.got}` : 'Missed!', { players: [pl], at, size: p.got === 3 ? 40 : 34, color: p.got ? C.yellow : C.white })
    }
    buzz(40)
    this.after(1.7, () => {
      const s = this.score
      if ((s[0] >= WIN || s[1] >= WIN) && (s[0] !== s[1] || this.round >= LAST)) return this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
      this.next()
    })
  }
}
