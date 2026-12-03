// Egg Catch: slide your basket under the hens. Eggs are worth one, gold ones three, rotten ones cost two; a feather
// shrinks the other player's basket for a while.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg } from '../draw.js'
import { THREE, View3D, Pieces, outline, toon } from '../three-kit.js'

const DURATION = 45, BASKET_Y = 88, HALF = 42, SMALL = 25, HENS = 3
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class EggCatch extends Scene {
  get hint() { return 'Slide your basket · catch the eggs, not the rotten ones' }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.p = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, id: null, small: -9, caught: -9, half: HALF, tilt: 0 }))
    this.hens = Array.from({ length: HENS }, (_, i) => ({ x: this.W * (0.2 + i * 0.3), home: this.W * (0.2 + i * 0.3), lay: -9 }))
    this.eggs = []
    this.nextAt = 0.4
    this.clock = 0
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'railway')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // Straw where the basket runs.
      box(ctx, -20, BASKET_Y - 34, this.W + 40, 62, '#F2D489', { stroke: C.ink, line: 4 })
      for (let i = 0; i < 70; i++) {
        const x = (i * 53) % (this.W + 20) - 10, y = BASKET_Y - 28 + ((i * 29) % 50), d = (i % 5) - 2
        seg(ctx, x, y, x + 11, y + d * 2, i % 2 ? '#DDB65C' : '#FBE7AE', 2.5)
      }
    })
    // The perch.
    box(ctx, -10, this.midY - 30, this.w + 20, 60, '#B4773F', { stroke: C.ink, line: 4 })
    for (let x = 10; x < this.w; x += 22) seg(ctx, x, this.midY - 22 + ((x * 7) % 45), x + 24, this.midY - 22 + ((x * 7) % 45), 'rgba(90,50,20,0.35)', 2.5)
  }

  hen3() {
    const g = new THREE.Group()
    const part = (geo, color, x, y, z, grow = [1.1, 1.1, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const body = part(new THREE.SphereGeometry(19, 22, 16), '#FFFDF7', 0, 17, -2)
    body.scale.set(1, 0.9, 1.1)
    g.wings = [-1, 1].map(k => {
      const w = part(new THREE.SphereGeometry(10, 16, 12), '#F1E6D2', k * 18, 17, -3, [1.16, 1.16, 1.16])
      w.scale.set(0.5, 0.8, 1.2)
      return w
    })
    part(new THREE.SphereGeometry(12, 18, 14), '#FFFDF7', 0, 29, 9)
    for (const z of [2, 7, 12]) part(new THREE.SphereGeometry(4, 10, 8), '#FF5A6B', 0, 40, z, [1.25, 1.2, 1.2])
    const beak = part(new THREE.ConeGeometry(4.4, 9, 10), '#FFA53A', 0, 33, 21, [1.2, 1.1, 1.2])
    beak.rotation.x = Math.PI / 2
    for (const k of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * 5, 39, 14)
      g.add(eye)
    }
    return g
  }

  basket3(pl) {
    const g = new THREE.Group()
    const outer = outline(new THREE.Mesh(new THREE.CylinderGeometry(HALF, HALF * 0.8, 24, 30), toon('#C98A4B')), [1.05, 1.06, 1.05])
    outer.position.y = 12
    outer.castShadow = true
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(HALF * 0.84, HALF * 0.84, 1, 30), toon('#6E4529'))
    hole.position.y = 24.6
    const rim = outline(new THREE.Mesh(new THREE.TorusGeometry(HALF * 0.93, 5, 10, 34), toon('#E2AE6C')), [1.02, 1.02, 1.3])
    rim.rotation.x = Math.PI / 2
    rim.position.y = 25
    const bow = outline(new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), toon(PLAYER_COLOR[pl])), [1.15, 1.15, 1.15])
    bow.position.set(0, 27, HALF * 0.9)
    g.add(outer, hole, rim, bow)
    for (const k of [-1, 1]) {
      const wing = outline(new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), toon(PLAYER_COLOR[pl])), [1.15, 1.15, 1.15])
      wing.scale.set(1.3, 0.7, 0.8)
      wing.position.set(k * 13, 27, HALF * 0.9)
      g.add(wing)
    }
    // A few eggs inside, more as the score grows.
    g.eggs = [[0, 0], [16, -8], [-16, -7], [9, 14], [-11, 13], [24, 8], [-25, 8], [2, -22]].map(([x, z]) => {
      const e = outline(new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), toon('#FFF6E4')), [1.13, 1.13, 1.13])
      e.scale.set(0.85, 0.85, 1.1)
      e.position.set(x, 25, z)
      e.visible = false
      g.add(e)
      return e
    })
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.hens3 = PLAYERS.map(() => this.hens.map(() => v.add(this.hen3())))
    this.baskets3 = PLAYERS.map(pl => v.add(this.basket3(pl)))
    this.eggs3 = new Pieces(v, kind => {
      const g = new THREE.Group()
      if (kind === 'feather') {
        const f = outline(new THREE.Mesh(new THREE.SphereGeometry(10, 14, 10), toon('#A86BF0')), [1.2, 1.14, 1.1])
        f.scale.set(0.5, 0.3, 1.5)
        f.position.y = 10
        const quill = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 34), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
        quill.position.set(0, 13, 3)
        g.add(f, quill)
        return g
      }
      const e = outline(new THREE.Mesh(new THREE.SphereGeometry(13, 20, 14), toon({ egg: '#FFF6E4', gold: '#FFC93D', rotten: '#8FB54A' }[kind])), [1.12, 1.12, 1.12])
      e.scale.set(0.86, 0.86, 1.12)
      e.position.y = 12
      e.castShadow = true
      g.add(e)
      const shine = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8 }))
      shine.scale.y = 0.4
      shine.position.set(-4, 22, -5)
      g.add(shine)
      if (kind === 'rotten') for (const [x, z] of [[-4, 0], [4, 0], [0, 7], [5, 9], [-5, 9]]) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(z ? 2 : 2.6, 8, 6), new THREE.MeshBasicMaterial({ color: z ? '#5E7F2C' : C.ink }))
        d.position.set(x, 22.5, z)
        g.add(d)
      }
      return g
    })
    return v
  }

  henY() { return this.H - 36 }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      this.hens.forEach((hen, i) => {
        const m = this.hens3[pl][i], k = t - hen.lay, push = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) : 0
        v.at(m, this.sp(hen.x, this.henY(), pl), push * 10 + Math.abs(Math.sin(t * 2.4 + i * 2)) * 2)
        m.rotation.y = this.angle(pl) + Math.sin(t * 1.3 + i) * 0.16
        m.scale.set(1 + push * 0.12, 1 - push * 0.15, 1 + push * 0.12)
        m.wings.forEach((w, s) => { w.rotation.z = (s ? -1 : 1) * push * 0.9 })
      })
      const p = this.p[pl], m = this.baskets3[pl], pulse = Math.max(0, 1 - (t - p.caught) / 0.2)
      const want = t - p.small < 5 ? SMALL : HALF
      p.half += (want - p.half) * 0.15
      v.at(m, this.sp(p.x, BASKET_Y, pl))
      m.scale.set((p.half / HALF) * (1 + pulse * 0.08), 1 - pulse * 0.12, (p.half / HALF) * (1 + pulse * 0.08))
      m.rotation.y = this.angle(pl)
      m.rotation.z = p.tilt * (pl ? -1 : 1)
      m.eggs.forEach((e, i) => { e.visible = this.score[pl] > i * 3 })
    }
    this.eggs3.begin()
    for (const e of this.eggs) {
      const m = this.eggs3.put(e.kind, this.sp(e.x + (e.kind === 'feather' ? Math.sin(t * 4 + e.seed) * 14 : 0), e.y, e.pl), 10, Math.min(1, (t - e.born) / 0.15 + 0.2))
      m.rotation.y = this.angle(e.pl) + (e.kind === 'feather' ? Math.sin(t * 4 + e.seed) * 0.8 : Math.sin(t * 5 + e.seed) * 0.35)
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, 4, 22)
    this.drawClock(ctx, this.timeLeft, DURATION, this.W - 26, 4, 16)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== null) return
    p.id = id
    p.want = this.lp(x, y, pl).x
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl]
    p.id ??= id
    if (p.id === id) p.want = this.lp(x, y, pl).x
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    if (!this.running) return
    this.clock += dt
    this.timeLeft = Math.max(0, DURATION - this.clock)
    this.hens.forEach((h, i) => { h.x = h.home + Math.sin(this.clock * (0.8 + i * 0.23) + i * 2) * this.W * 0.11 })
    this.nextAt -= dt
    if (this.nextAt <= 0) {
      this.nextAt = Math.max(0.36, 0.95 - this.clock * 0.014)
      const hen = this.hens[Math.floor(Math.random() * HENS)], u = Math.random()
      const kind = u < 0.62 ? 'egg' : u < 0.75 ? 'gold' : u < 0.93 ? 'rotten' : 'feather'
      hen.lay = this.time
      sfx('tick')
      // The same egg for both.
      for (const pl of PLAYERS) this.eggs.push({ pl, kind, x: hen.x, y: this.henY() - 22, v: kind === 'feather' ? 150 : kind === 'gold' ? 250 + this.clock * 2.4 : 195 + this.clock * 2.4, seed: Math.random() * 9, born: this.time })
    }
    for (const pl of PLAYERS) {
      const p = this.p[pl], was = p.x
      p.x += clamp((clamp(p.want, p.half, this.W - p.half) - p.x) * 16, -620, 620) * dt
      p.tilt += (clamp((p.x - was) / dt / 2400, -0.22, 0.22) - p.tilt) * 0.2
    }
    for (const e of this.eggs) {
      const was = e.y, p = this.p[e.pl]
      e.y -= e.v * dt
      if (was >= BASKET_Y && e.y < BASKET_Y && Math.abs(e.x - p.x) < p.half + 8) {
        e.gone = true
        this.take(e)
      } else if (e.y < BASKET_Y - 30) {
        e.gone = true
        const q = this.sp(e.x, e.y, e.pl)
        if (e.kind !== 'feather') this.puff(q.x, q.y, e.kind === 'gold' ? C.yellow : e.kind === 'rotten' ? '#8FB54A' : '#FFF6E4', 9, 5)
        sfx('splat')
      }
    }
    this.eggs = this.eggs.filter(e => !e.gone)
    if (this.timeLeft <= 0) {
      this.running = false
      this.eggs = []
      this.finish(leader(this.score))
    }
  }

  take(e) {
    const { pl } = e, p = this.p[pl], q = this.sp(p.x, BASKET_Y, pl)
    const say = (str, color) => this.pop(str, { players: [pl], at: { x: clamp(p.x, 50, this.W - 50), y: BASKET_Y + 62 }, size: 30, color, hold: 0.15 })
    p.caught = this.time
    if (e.kind === 'rotten') {
      this.score[pl] = Math.max(0, this.score[pl] - 2)
      this.puff(q.x, q.y, '#8FB54A', 20, 8)
      say('Yuck! -2', '#B7E06A')
      this.shake(5)
      sfx('splat')
      return buzz(30)
    }
    sfx('pop')
    buzz(8)
    if (e.kind === 'feather') {
      this.p[other(pl)].small = this.time
      say('They shrink!', C.yellow)
      this.pop('Tiny basket!', { players: [other(pl)], size: 34, color: C.red, hold: 0.4 })
      return
    }
    this.score[pl] += e.kind === 'gold' ? 3 : 1
    if (e.kind === 'gold') {
      say('+3', C.yellow)
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.yellow, C.white], 12)
    } else this.spark(q.x, q.y, 0.5)
  }
}
