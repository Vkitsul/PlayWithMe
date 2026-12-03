// Plate Spin: six plates on poles each. Tap one to spin it before it falls; tapping a fast one makes it wobble.
// All six in the green sends a gust to the other side. Three broken plates and it is over.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, paintTexture, toon } from '../three-kit.js'

const LIVES = 3, N = 6, GREEN = 0.5, FULL = 0.86, TAP = 0.3, GUST = 4, REST = 9
const RIM = ['#FF8FB0', '#7FD4F2', '#FFC93D', '#8FE0A8', '#C79BFF', '#FFA86B']

export class PlateSpin extends Scene {
  get hint() { return 'Tap the slow plates · leave the fast ones alone' }

  build() {
    this.r = Math.min(this.W / 7.7, (this.H - 120) / 4.4)
    this.lives = [LIVES, LIVES]
    this.plates = PLAYERS.map(() => Array.from({ length: N }, () => ({ e: 0.62 + Math.random() * 0.26, turn: Math.random() * 6, tip: 0, wob: 0, tap: -9, broken: -9, pace: 0.85 + Math.random() * 0.3 })))
    this.gust = [-9, -9]
    this.ready = [3, 3]
    this.clock = 0
    this.running = false
  }

  begin() { this.running = true }

  spot(i) { return { x: this.W * (0.18 + (i % 3) * 0.32), y: 56 + (this.H - 78) * (i < 3 ? 0.26 : 0.76) } }

  get crowd() { return [[10, this.W - 10]] }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (let i = 0; i < N; i++) {
        const s = this.spot(i)
        for (const [k, fill] of [[1.22, C.ink], [1.16, '#FFF3DE'], [1.02, PLAYER_COLOR[pl] + '66']]) {
          circle(ctx, s.x, s.y, this.r * k)
          ctx.fillStyle = fill
          ctx.fill()
        }
      }
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  build3D() {
    const v = new View3D(this), r = this.r
    const geo = new THREE.LatheGeometry([[0, 4], [r * 0.55, 4], [r * 0.7, 7], [r, 11], [r, 14], [r * 0.7, 10], [r * 0.55, 8], [0, 8]].map(([x, y]) => new THREE.Vector2(x, y)), 40)
    this.plates3 = PLAYERS.map(pl => this.plates[pl].map((_, i) => {
      const g = new THREE.Group(), tilt = new THREE.Group()
      const dish = outline(new THREE.Mesh(geo, toon('#FFFDF7', { side: THREE.DoubleSide })), [1.06, 1.1, 1.06])
      dish.castShadow = true
      const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 40), toon('#FFFFFF', { transparent: true, map: paintTexture(100, 100, c => {
        c.translate(50, 50)
        for (let k = 0; k < 12; k++) {
          c.beginPath()
          c.moveTo(0, 0)
          c.arc(0, 0, 49, (k * Math.PI) / 6, ((k + 0.5) * Math.PI) / 6)
          c.fillStyle = k % 3 ? RIM[i] : PLAYER_COLOR[pl]
          c.fill()
        }
        circle(c, 0, 0, 32)
        c.fillStyle = '#FFFDF7'
        c.fill()
        c.lineWidth = 2.5
        c.strokeStyle = RIM[i]
        c.stroke()
        for (let k = 0; k < 5; k++) {
          circle(c, Math.cos(k * 1.2566) * 14, Math.sin(k * 1.2566) * 14, 8)
          c.fillStyle = RIM[i]
          c.fill()
        }
        circle(c, 0, 0, 8)
        c.fillStyle = '#FFC93D'
        c.fill()
      }) }))
      face.rotation.x = -Math.PI / 2
      face.position.y = 14.5
      tilt.add(dish, face)
      const pole = outline(new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 34, 12), toon('#D99A5B')), [1.2, 1, 1.2])
      pole.position.y = 17
      tilt.position.y = 32
      g.add(pole, tilt)
      g.tilt = tilt
      v.at(v.add(g), this.sp(this.spot(i).x, this.spot(i).y, pl))
      return g
    }))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) this.plates[pl].forEach((p, i) => {
      const g = this.plates3[pl][i], k = t - p.broken, lost = p.broken > 0 || k < 1.2
      const low = Math.max(0, 1 - p.e / GREEN), lean = Math.min(0.75, low * 0.55 + p.wob * 0.4)
      p.turn += 0.016 * (2 + p.e * 13)
      g.tilt.visible = !lost || k < 0.5
      g.tilt.rotation.set(Math.sin(t * 7 + i) * lean, 0, Math.cos(t * 7 + i) * lean)
      g.tilt.children.forEach(m => { m.rotation[m.geometry.type === 'CircleGeometry' ? 'z' : 'y'] = p.turn })
      const bump = Math.max(0, 1 - (t - p.tap) / 0.18)
      g.tilt.position.y = lost ? 32 - k * 70 : 32 + bump * 6
      g.tilt.scale.setScalar(lost ? Math.max(0.01, 1 - k) : 1 + bump * 0.07)
      if (lost) g.tilt.rotation.x += k * 4
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const blow = t - this.gust[pl] < GUST
      this.plates[pl].forEach((p, i) => {
        const l = this.spot(i), q = this.sp(l.x, l.y, pl)
        if (p.broken > 0) return label(ctx, '✕', q.x, q.y, this.r * 0.8, { fill: 'rgba(255,255,255,0.85)', angle: this.angle(pl) })
        const a0 = this.angle(pl) - Math.PI / 2, col = p.e > FULL ? '#58A6FF' : p.e > GREEN ? '#3FC07A' : p.e > 0.24 ? '#FFB42E' : '#FF4D5E'
        ctx.lineCap = 'round'
        for (const [w, s, e] of [[11, C.ink, 1], [6, 'rgba(255,255,255,0.35)', 1], [6, col, Math.max(0.02, Math.min(1, p.e))]]) {
          ctx.beginPath()
          ctx.arc(q.x, q.y, this.r * 1.2, a0, a0 + Math.PI * 2 * e)
          ctx.lineWidth = w
          ctx.strokeStyle = s
          ctx.stroke()
        }
        if (p.e < 0.24 && Math.floor(t * 7) % 2) label(ctx, '!', q.x, q.y, this.r * 1.1, { fill: '#FF4D5E', angle: this.angle(pl) })
      })
      const top = this.sp(this.W / 2, 28, pl)
      ctx.save()
      ctx.translate(top.x, top.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -46, -16, 92, 32, 'rgba(36,33,59,0.78)', { r: 16 })
      for (let i = 0; i < LIVES; i++) label(ctx, '♥', (i - 1) * 27, 1, 24, { fill: i < this.lives[pl] ? '#FF6B7E' : 'rgba(255,255,255,0.22)', outline: null })
      ctx.restore()
      if (blow) {
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'
        ctx.lineWidth = 4
        for (let i = 0; i < 7; i++) {
          const x = ((t * 420 + i * 97) % (this.w + 140)) - 100, y = this.sp(0, 70 + i * ((this.H - 90) / 7), pl).y
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.quadraticCurveTo(x + 35, y - 9, x + 70, y)
          ctx.stroke()
        }
      }
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.running || this.over) return
    const l = this.lp(x, y, pl)
    let best = -1, near = this.r * 1.5
    this.plates[pl].forEach((p, i) => {
      const s = this.spot(i), d = Math.hypot(s.x - l.x, s.y - l.y)
      if (p.broken < 0 && d < near) [best, near] = [i, d]
    })
    if (best < 0) return
    const p = this.plates[pl][best]
    if (this.time - p.tap < 0.16) return
    p.tap = this.time
    if (p.e > FULL) {
      p.wob = 1
      p.e -= 0.42
      this.pop('Too fast!', { players: [pl], at: this.spot(best), size: 24, color: '#BFE0FF', hold: 0.2 })
      return buzz(26)
    }
    p.e = Math.min(1.02, p.e + TAP)
    const q = this.sp(this.spot(best).x, this.spot(best).y, pl)
    this.spark(q.x, q.y, 0.4, RIM[best])
    buzz(12)
  }

  tick(dt) {
    if (!this.running || this.over) return
    this.clock += dt
    const pace = 0.1 + Math.min(0.2, this.clock * 0.0032), t = this.time
    for (const pl of PLAYERS) {
      const blow = t - this.gust[pl] < GUST
      for (const [i, p] of this.plates[pl].entries()) {
        if (p.broken > 0) continue
        p.wob = Math.max(0, p.wob - dt * 1.2)
        p.e -= dt * pace * p.pace * (blow ? 1.8 : 1)
        if (p.e > 0) continue
        p.broken = t
        this.lives[pl]--
        const q = this.sp(this.spot(i).x, this.spot(i).y, pl)
        this.spark(q.x, q.y, 1.2, '#FFFDF7')
        this.puff(q.x, q.y, '#FFFDF7', 12, 8)
        this.shake(5)
        this.pop('Crash!', { players: [pl], at: this.spot(i), size: 32, color: C.red })
        sfx('splat')
        buzz(45)
      }
      if (t > (this.ready[pl] ?? 0) && this.clock > 3 && this.plates[pl].every(p => p.broken > 0 || p.e > GREEN)) {
        this.ready[pl] = t + REST
        this.gust[other(pl)] = t
        this.pop('All green! Gust!', { players: [pl], size: 34, color: '#A8F0C4' })
        this.pop('Windy!', { players: [other(pl)], size: 40, color: '#BFE8FF' })
        sfx('shoot')
      }
    }
    const out = PLAYERS.map(pl => this.lives[pl] <= 0)
    if (out[0] || out[1]) this.finish(out[0] && out[1] ? null : out[0] ? 1 : 0)
  }
}
