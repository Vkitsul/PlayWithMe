// Bubble Pop: bubbles rise through each half; pop them with as many fingers as you like. Big ones split, gold ones are
// worth three, puffer fish cost three. Popping a bubble with the other player's fish inside sends it to them.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, Pieces, outline, toon } from '../three-kit.js'

const DURATION = 40, SIZES = [18, 25, 34]

export class BubblePop extends Scene {
  get hint() { return 'Pop bubbles with any finger · not the puffer fish!' }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.things = []
    this.nextAt = 0
    this.clock = 0
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    box(ctx, -10, this.midY - 5, this.w + 20, 10, C.ink)
    for (let x = 8; x < this.w; x += 26) {
      ctx.beginPath()
      ctx.arc(x, this.midY, 5, 0, Math.PI * 2)
      ctx.fillStyle = ['#FFFDF7', '#FFC93D'][Math.floor(x / 26) % 2]
      ctx.fill()
    }
  }

  bubble3(kind) {
    const g = new THREE.Group()
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      g.add(m)
      return m
    }
    if (kind === 'puffer') {
      const body = outline(add(new THREE.SphereGeometry(10, 20, 14), toon('#FFB238'), 0, 10, 0), [1.1, 1.1, 1.1])
      body.castShadow = true
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, cone = outline(add(new THREE.ConeGeometry(2, 6, 8), toon('#E8842E'), Math.cos(a) * 11, 10, Math.sin(a) * 11), [1.4, 1.1, 1.4])
        cone.rotation.set(0, -a, -Math.PI / 2, 'YXZ')
      }
    } else if (kind !== 'splash') {
      const [tint, edge] = { blue: ['#9AD8FF', '#FFFFFF'], gold: ['#FFD84A', '#FFF6C8'], fish0: ['#FFB0B8', '#FFFFFF'], fish1: ['#A9CBFF', '#FFFFFF'] }[kind]
      const skin = add(new THREE.SphereGeometry(10, 26, 18), kind === 'gold' ? toon(tint) : new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.42, depthWrite: false }), 0, 10, 0)
      skin.renderOrder = 2
      const rim = add(new THREE.TorusGeometry(9.7, 0.75, 8, 34), new THREE.MeshBasicMaterial({ color: C.ink }), 0, 10, 0)
      const inner = add(new THREE.TorusGeometry(8.7, 0.55, 8, 34), new THREE.MeshBasicMaterial({ color: edge, transparent: true, opacity: 0.75 }), 0, 10, 0)
      rim.rotation.x = inner.rotation.x = Math.PI / 2
      const shine = add(new THREE.SphereGeometry(2.4, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), -3.6, 17, -4.2)
      shine.scale.set(1.3, 0.3, 0.8)
      shine.rotation.y = 0.6
      if (kind.startsWith('fish')) {
        const color = PLAYER_COLOR[+kind[4]]
        const fish = outline(add(new THREE.SphereGeometry(4.6, 16, 12), toon(color), 0.8, 8, 0), [1.18, 1.2, 1.2])
        fish.scale.set(1.15, 0.8, 0.85)
        const tail = outline(add(new THREE.ConeGeometry(3.2, 4.6, 4), toon(color), -5.4, 8, 0), [1.2, 1.1, 1.2])
        tail.rotation.z = -Math.PI / 2
        add(new THREE.SphereGeometry(1.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), 3, 11.6, -1)
        add(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: C.ink }), 3.3, 12.6, -1)
      }
    }
    if (kind === 'puffer' || kind === 'gold' || kind === 'blue') {
      const cross = kind === 'puffer'
      for (const k of [-1, 1]) {
        const eye = add(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), k * 3.1, 18, -1.6)
        eye.scale.y = 0.45
        add(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }), k * 3.1 - k * (cross ? 0.5 : 0), 19, -1.6)
        const cheek = add(new THREE.SphereGeometry(1.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#FF8FA8' }), k * 5, 17, 1.8)
        cheek.scale.set(1.2, 0.3, 0.7)
      }
      const mouth = add(new THREE.TorusGeometry(1.5, 0.45, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: C.ink }), 0, 19.4, cross ? 3.4 : 1.6)
      mouth.rotation.set(Math.PI / 2, 0, cross ? Math.PI : 0)
    }
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.pool3 = new Pieces(v, kind => this.bubble3(kind))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.pool3.begin()
    for (const o of this.things) {
      const k = Math.min(1, (t - o.born) / 0.18), wob = Math.sin(t * 3 + o.seed) * 0.05
      // The nearest to the middle shrinks into the net, so nothing pokes into the other half.
      const edge = Math.min(1, Math.max(0.05, (this.H - 8 - o.y) / (o.r + 4)))
      const m = this.pool3.put(o.kind, this.sp(o.x, o.y, o.pl), 4, (o.r / 10) * k * edge)
      m.scale.set(m.scale.x * (1 + wob), m.scale.y, m.scale.z * (1 - wob))
      m.rotation.y = this.angle(o.pl) + Math.sin(t * 1.7 + o.seed) * 0.15
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, 16, 26)
    this.drawClock(ctx, this.timeLeft, DURATION, 30, 18)
  }

  add(pl, kind, r, x, y, vx = 0) {
    this.things.push({ pl, kind, r, x, y, vx, v: (54 + this.clock * 1.5) * (1.25 - r / 90) * (0.85 + Math.random() * 0.3), seed: Math.random() * 9, born: this.time })
  }

  tick(dt) {
    if (!this.running) return
    this.clock += dt
    this.timeLeft = Math.max(0, DURATION - this.clock)
    this.nextAt -= dt
    if (this.nextAt <= 0) {
      this.nextAt = Math.max(0.28, 0.62 - this.clock * 0.009)
      // The same for both, so nobody is luckier.
      const u = Math.random(), x = 34 + Math.random() * (this.W - 68), big = Math.random()
      const kind = u < 0.66 ? 'blue' : u < 0.8 ? 'puffer' : u < 0.9 ? 'gold' : 'fish'
      for (const pl of PLAYERS) this.add(pl, kind === 'fish' ? `fish${other(pl)}` : kind, kind === 'blue' ? SIZES[big < 0.45 ? 2 : big < 0.8 ? 1 : 0] : kind === 'gold' ? 20 : 25, x, -this.field.y - 30)
    }
    for (const o of this.things) {
      o.y += o.v * dt
      o.x += (o.vx + Math.sin(this.time * 1.6 + o.seed) * 16) * dt
      o.vx *= Math.exp(-2.5 * dt)
      if (o.x < o.r || o.x > this.W - o.r) {
        o.vx = Math.abs(o.vx) * (o.x < o.r ? 1 : -1)
        o.x = Math.max(o.r, Math.min(this.W - o.r, o.x))
      }
    }
    this.things = this.things.filter(o => o.y < this.H - 6)
    if (this.timeLeft <= 0) {
      this.running = false
      this.things = []
      this.finish(leader(this.score))
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.running) return
    const l = this.lp(x, y, pl)
    let best = null
    for (const o of this.things) {
      const d = Math.hypot(o.x - l.x, o.y - l.y)
      // A little help for small ones; puffers must really be hit.
      if (o.pl === pl && d < o.r + (o.kind === 'puffer' ? 0 : 14) && (!best || d - o.r < best.d)) best = { o, d: d - o.r }
    }
    if (best) this.burst(best.o)
  }

  burst(o) {
    const pl = o.pl, p = this.sp(o.x, o.y, pl), say = (str, color) => this.pop(str, { players: [pl], at: { x: o.x, y: Math.min(this.H - 40, o.y + 14) }, size: 28, color, hold: 0.15 })
    this.things.splice(this.things.indexOf(o), 1)
    if (o.kind === 'puffer') {
      this.score[pl] = Math.max(0, this.score[pl] - 3)
      say('-3', C.red)
      this.puff(p.x, p.y, '#FFB238', 18, 8)
      this.shake(6)
      sfx('splat')
      buzz(35)
      return
    }
    const gold = o.kind === 'gold', fish = o.kind.startsWith('fish')
    this.score[pl] += gold ? 3 : 1
    this.spark(p.x, p.y, o.r / 24, gold ? C.yellow : '#E4F7FF')
    sfx('pop')
    buzz(6)
    if (gold) {
      say('+3', C.yellow)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 10)
    }
    if (fish) {
      // Its own fish comes back as a puffer.
      say('Take that!', C.yellow)
      this.add(other(pl), 'puffer', 28, 40 + Math.random() * (this.W - 80), -this.field.y - 20)
    }
    const i = SIZES.indexOf(o.r)
    if (o.kind === 'blue' && i > 0) for (const k of [-1, 1]) this.add(pl, 'blue', SIZES[i - 1], o.x + k * o.r * 0.5, o.y, k * 110)
  }
}
