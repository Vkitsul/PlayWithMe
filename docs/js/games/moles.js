// Mole Mash: both players get the same moles at the same moment in their own garden. Golden ones are
// worth 3, hedgehogs cost 2, and one in a hard hat takes two bops for 2 points. Most points after 30 seconds wins.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, box } from '../draw.js'
import { THREE, View3D, Pieces, blob, toon, outline } from '../three-kit.js'

const DURATION = 30
const KINDS = { mole: { points: 1, color: '#B97A4A' }, gold: { points: 3, color: '#FFC93D' }, hog: { points: -2, color: '#6E7192' }, hard: { points: 0, color: '#B97A4A' }, bare: { points: 2, color: '#B97A4A' } }

export class MoleMash extends Scene {
  get hint() { return 'Bop the moles · gold is 3 · hard hats take two bops · leave the spiky ones alone' }

  build() {
    this.timeLeft = DURATION
    this.score = [0, 0]
    this.cw = this.W / 3
    this.ch = Math.min((this.H - 96) / 3, 112)
    this.r = Math.min(this.cw, this.ch) * 0.34
    this.up = [Array(9).fill(null), Array(9).fill(null)]
    this.spawnIn = 0.3
  }

  /** Local center of hole `i`. */
  hole(i) { return { x: this.cw * ((i % 3) + 0.5), y: 30 + this.ch * (Math.floor(i / 3) + 0.5) } }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (let i = 0; i < 9; i++) {
        const h = this.hole(i)
        for (const [k, fill] of [[1.45, '#8A6A3B'], [1.12, '#3E2A1C']]) {
          ctx.beginPath()
          ctx.ellipse(h.x, h.y, this.r * k, this.r * k * 0.9, 0, 0, Math.PI * 2)
          ctx.fillStyle = fill
          ctx.fill()
          ctx.strokeStyle = C.ink
          ctx.lineWidth = 3.5
          ctx.stroke()
        }
      }
    })
    // A picket fence between the gardens.
    box(ctx, -10, this.midY - 5, this.w + 20, 10, '#FFFDF7', { stroke: C.ink, line: 3 })
    for (let x = 8; x < this.w; x += 26) box(ctx, x - 7, this.midY - 17, 14, 34, '#FFFDF7', { stroke: C.ink, line: 3, r: 6 })
  }

  makeCritter(key) {
    const [kind, pl] = key.split(':')
    const g = blob(KINDS[kind].color, this.r, this.angle(+pl))
    if (kind === 'hog') {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2, spike = outline(new THREE.Mesh(new THREE.ConeGeometry(this.r * 0.17, this.r * 0.5, 8), toon('#3B3F5C')), [1.2, 1.08, 1.2])
        spike.position.set(Math.cos(a) * this.r * 1.05, this.r, Math.sin(a) * this.r * 1.05)
        spike.rotation.set(Math.PI / 2, 0, -a - Math.PI / 2, 'YXZ')
        spike.lookAt(Math.cos(a) * this.r * 3, this.r, Math.sin(a) * this.r * 3)
        spike.rotateX(Math.PI / 2)
        g.add(spike)
      }
      g.sad(true)
    } else {
      const nose = outline(new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.15, 12, 8), toon('#FF9EB8')), [1.25, 1.25, 1.25])
      nose.position.set(0, this.r * 1.98, this.r * 0.02)
      g.face.add(nose)
      if (kind === 'hard') {
        const hat = outline(new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon('#FF9F43')), [1.12, 1.12, 1.12])
        hat.position.set(0, this.r * 1.25, -this.r * 0.55)
        hat.rotation.x = -0.75
        g.add(hat)
      }
    }
    return g
  }

  draw(ctx) {
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, key => this.makeCritter(key))
    this.pool3.begin()
    for (const pl of PLAYERS) this.up[pl].forEach((m, i) => {
      if (!m) return
      const h = this.hole(i), age = this.time - m.t0, left = m.t0 + m.stay - this.time
      let s = Math.min(1, age / 0.12, Math.max(0, left) / 0.12)
      if (m.hitAt !== undefined) s = Math.max(0, 1 - (this.time - m.hitAt) / 0.22)
      if (s <= 0.02) return
      const mesh = this.pool3.put(`${m.kind}:${pl}`, this.sp(h.x, h.y, pl), m.hitAt === undefined ? Math.sin(age * 9) * 3 : 0, s)
      const to = this.sv(0, -1, pl)
      mesh.look(to.x, to.y)
      // Bopped ones are squashed flat before they vanish.
      if (m.hitAt !== undefined) mesh.scale.set(1.25, 0.35 * s, 1.25)
    })
    this.v3.draw(ctx)
    this.drawScore(ctx, this.score, this.H - 42, 24, this.W * 0.3)
    this.drawClock(ctx, this.timeLeft, DURATION, this.W * 0.7, this.H - 42)
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    const i = this.up[pl].findIndex((m, k) => m && m.hitAt === undefined && Math.hypot(l.x - this.hole(k).x, l.y - this.hole(k).y) < this.r * 1.45)
    if (i < 0) return
    const m = this.up[pl][i], p = KINDS[m.kind].points, at = this.hole(i)
    if (m.kind === 'hard') {
      // The hat flies off; the mole is dazed for a moment longer.
      const c = this.sp(at.x, at.y, pl)
      Object.assign(m, { kind: 'bare', stay: m.stay + 0.45 })
      this.spark(c.x, c.y, 0.7, '#FF9F43')
      sfx('tap')
      return buzz(12)
    }
    m.hitAt = this.time
    this.score[pl] += p
    this.pop(p > 0 ? `+${p}` : String(p), { players: [pl], at, size: 34, color: p > 0 ? C.yellow : C.red, hold: 0.15 })
    if (m.kind === 'gold') {
      const s = this.sp(at.x, at.y, pl)
      this.confetti(s.x, s.y, [C.yellow, C.white], 16)
    }
    const c = this.sp(at.x, at.y, pl)
    this.spark(c.x, c.y, 0.9, KINDS[m.kind].color)
    if (p < 0) this.shake(6)
    buzz(p < 0 ? 50 : 20)
  }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) this.up[pl].forEach((m, i) => {
      if (m && (m.hitAt !== undefined ? this.time - m.hitAt > 0.22 : this.time > m.t0 + m.stay)) this.up[pl][i] = null
    })
    if (this.timeLeft <= 0) return this.finish(leader(this.score))
    this.spawnIn -= dt
    if (this.spawnIn > 0) return
    // Faster and shorter as time runs out; the same critter appears in both gardens.
    const rush = 1 - this.timeLeft / DURATION
    this.spawnIn = 0.62 - rush * 0.3
    const free = [...Array(9).keys()].filter(i => !this.up[0][i] && !this.up[1][i])
    if (!free.length) return
    const i = free[Math.floor(Math.random() * free.length)], roll = Math.random()
    const kind = roll < 0.1 ? 'gold' : roll < 0.28 ? 'hog' : roll < 0.45 ? 'hard' : 'mole'
    const stay = (kind === 'gold' ? 0.85 : 1.25) - rush * 0.35 + (kind === 'hard' ? 0.2 : 0)
    for (const pl of PLAYERS) this.up[pl][i] = { kind, t0: this.time, stay }
    sfx('tick')
  }
}
