// Honey Sneak: a bear sleeps in the middle. Hold to tiptoe up, take a pot and carry it home; let go before the bear
// opens its eyes. First to 3 pots.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, outline, puck, toon } from '../three-kit.js'

const WIN = 3, PACE = 92, SLIDE = 0.16, STIR = 0.62, HOME = 58

export class HoneySneak extends Scene {
  get hint() { return 'Hold to tiptoe · let go before the bear wakes up' }

  build() {
    this.score = [0, 0]
    this.far = this.H - 78
    this.p = PLAYERS.map(() => ({ y: HOME, v: 0, ids: new Set(), pot: false, caught: -9, back: 0, step: 0 }))
    this.bear = { mode: 'sleep', until: 99, t: 0, yaw: Math.PI / 2 }
    this.running = false
  }

  begin() {
    this.running = true
    this.sleep()
  }

  get crowd() { return [[44, this.W]] }

  set(mode, dur) { this.bear = { ...this.bear, mode, t: this.time, until: this.time + dur } }
  sleep() { this.set('sleep', 1.1 + Math.random() * 2.4) }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      ctx.lineCap = 'round'
      for (const [w, s] of [[86, C.ink], [78, '#E6C48A'], [56, '#F1D7A6']]) {
        ctx.beginPath()
        ctx.moveTo(this.W / 2, HOME - 4)
        ctx.lineTo(this.W / 2, this.H)
        ctx.lineWidth = w
        ctx.strokeStyle = s
        ctx.stroke()
      }
      for (let i = 0; i < 7; i++) {
        ctx.beginPath()
        ctx.ellipse(this.W / 2 + (i % 2 ? 15 : -15), HOME + 34 + i * ((this.far - HOME - 50) / 7), 7, 10, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(150,100,45,0.28)'
        ctx.fill()
      }
      for (const [r, f] of [[50, C.ink], [46, PLAYER_COLOR[pl]], [36, '#FFF3DE']]) {
        circle(ctx, this.W / 2, HOME, r)
        ctx.fillStyle = f
        ctx.fill()
      }
    })
    circle(ctx, this.w / 2, this.midY, 92)
    ctx.fillStyle = C.ink
    ctx.fill()
    circle(ctx, this.w / 2, this.midY, 88)
    ctx.fillStyle = '#B98A58'
    ctx.fill()
    circle(ctx, this.w / 2, this.midY, 72)
    ctx.fillStyle = '#A2744A'
    ctx.fill()
  }

  bear3() {
    const g = new THREE.Group(), fur = '#8A5A34', pale = '#E3B98A'
    const part = (r, color, x, y, z, sx = 1, sy = 1, sz = 1, grow = 1.08, parent = g) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), toon(color)), [grow, grow, grow])
      m.scale.set(sx, sy, sz)
      m.position.set(x, y, z)
      m.castShadow = true
      parent.add(m)
      return m
    }
    g.belly = part(46, fur, 0, 30, 14, 1.05, 0.7, 1)
    for (const k of [-1, 1]) part(17, fur, k * 44, 18, -10, 1, 0.8, 1.2, 1.12)
    const head = new THREE.Group()
    head.position.set(0, 52, -10)
    g.add(head)
    part(36, fur, 0, 0, 0, 1.05, 0.85, 0.95, 1.08, head)
    for (const k of [-1, 1]) {
      part(12, fur, k * 30, 6, 22, 1, 1, 0.7, 1.16, head)
      part(7, pale, k * 30, 14, 20, 1, 0.5, 0.7, 1.01, head)
    }
    part(17, pale, 0, 20, -20, 1.15, 0.7, 0.85, 1.12, head)
    part(6, C.ink, 0, 33, -27, 1.4, 0.7, 0.9, 1.01, head)
    g.mouth = part(8, '#FF6B7E', 0, 31, -14, 1.1, 0.4, 0.8, 1.2, head)
    g.eyes = [-1, 1].map(k => {
      const eye = part(9, '#FFFFFF', k * 15, 27, -4, 1, 0.5, 1, 1.15, head)
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      pupil.position.set(0, 6, -2)
      eye.add(pupil)
      return eye
    })
    g.lids = [-1, 1].map(k => {
      const lid = new THREE.Mesh(new THREE.TorusGeometry(8, 1.9, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: C.ink }))
      lid.rotation.x = Math.PI / 2
      lid.position.set(k * 15, 33, -6)
      head.add(lid)
      return lid
    })
    g.head = head
    return g
  }

  pot3() {
    const g = new THREE.Group()
    const b = puck('#C9763A', 15, 18)
    const honey = outline(new THREE.Mesh(new THREE.SphereGeometry(12, 18, 12), toon('#FFC02E')), [1.12, 1.12, 1.12])
    honey.scale.y = 0.6
    honey.position.y = 18
    const drip = outline(new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), toon('#FFC02E')), [1.25, 1.25, 1.25])
    drip.position.set(8, 17, 10)
    const shine = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8 }))
    shine.scale.y = 0.4
    shine.position.set(-4, 25, -4)
    g.add(b, honey, drip, shine)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.bear3d = v.add(this.bear3())
    v.at(this.bear3d, { x: this.w / 2, y: this.midY })
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 24, this.angle(pl))))
    this.pots3 = PLAYERS.map(() => v.add(this.pot3()))
    this.kept3 = PLAYERS.map(pl => Array.from({ length: WIN }, (_, i) => v.at(v.add(this.pot3()), this.sp(this.W * 0.82 + (i - 1) * 2, HOME - 18 + i * 34, pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, b = this.bear, m = this.bear3d, k = t - b.t
    const awake = b.mode === 'awake', stir = b.mode === 'stir'
    const want = awake ? (Math.floor(k / 0.42) % 2 ? Math.PI : 0) : Math.PI / 2
    b.yaw += Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)) * (awake ? 0.2 : 0.06)
    m.head.rotation.y = b.yaw
    const breath = Math.sin(t * (awake ? 5 : 2.2))
    m.belly.scale.set(1.05 + breath * 0.03, 0.7 + breath * 0.05, 1 + breath * 0.03)
    m.head.position.y = 52 + (awake ? 10 : breath * 3)
    m.head.position.x = stir ? Math.sin(k * 30) * 3 : 0
    m.eyes.forEach((e, i) => {
      e.visible = awake || (stir && i === 0)
      e.scale.z = awake ? 1 : 0.45
      m.lids[i].visible = !e.visible
    })
    m.mouth.visible = awake
    m.mouth.scale.z = awake ? 0.6 + Math.abs(Math.sin(t * 12)) * 0.5 : 0.3
    for (const pl of PLAYERS) {
      const p = this.p[pl], c = t - p.caught, q = this.sp(this.W / 2, p.y, pl), walking = p.v > 8
      v.at(this.blobs3[pl], { ...q, vx: 0, vy: 0 }, walking ? Math.abs(Math.sin(p.step * 0.16)) * 9 : 0)
      this.blobs3[pl].look(Math.sin(t * 1.5 + pl) * 0.4, (pl ? 1 : -1) * (p.pot ? -1 : 1))
      this.blobs3[pl].rotation.z = walking ? Math.sin(p.step * 0.16) * 0.16 : 0
      this.blobs3[pl].rotation.y = c < 0.7 ? (c / 0.7) * Math.PI * 4 : 0
      const pot = this.pots3[pl], at = p.pot ? { x: q.x + (pl ? -1 : 1) * 22, y: q.y } : this.sp(this.W / 2 + 26, this.far + 4, pl)
      v.at(pot, at, p.pot ? 22 : 0)
      pot.scale.setScalar(p.pot ? 0.9 : 1 + Math.sin(t * 4) * 0.05)
      this.kept3[pl].forEach((g, i) => {
        g.visible = i < this.score[pl]
        g.scale.setScalar(0.85)
      })
    }
    v.draw(ctx)
    const mid = { x: this.w / 2, y: this.midY }
    if (b.mode === 'sleep') for (const pl of PLAYERS) for (let i = 0; i < 3; i++) {
      const u = (t * 0.45 + i / 3) % 1, q = this.sp(this.W / 2 - 74 - u * 34, this.H - 8 - u * 34, pl)
      label(ctx, 'z', q.x, q.y, 18 + u * 18, { angle: this.angle(pl) + 0.2, alpha: 1 - u, fill: C.white })
    }
    if (stir) for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2 - 122, this.H - 34, pl)
      label(ctx, '?', q.x, q.y, 44 + Math.sin(k * 24) * 4, { angle: this.angle(pl), fill: C.yellow })
    }
    if (awake) for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2 - 122, this.H - 34, pl)
      label(ctx, '!', q.x, q.y, 56, { angle: this.angle(pl), fill: C.red })
    }
    if (awake) {
      circle(ctx, mid.x, mid.y, 96 + Math.sin(t * 14) * 4)
      ctx.lineWidth = 6
      ctx.strokeStyle = 'rgba(255,77,94,0.85)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const p = this.p[pl], q = this.sp(this.W * 0.16, HOME, pl)
      const hold = p.ids.size > 0
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -44, -22, 88, 44, hold ? '#FFE08A' : '#FFFDF7', { stroke: C.ink, line: 4, r: 18 })
      label(ctx, hold ? (p.pot ? 'Home!' : 'Shh…') : 'Hold', 0, 1, 20, { fill: PLAYER_COLOR[pl], outline: null })
      ctx.restore()
    }
    this.drawScore(ctx, this.score, this.H * 0.62, 24, 44)
  }

  touchDown(id, x, y, pl) { this.p[pl].ids.add(id) }
  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time, b = this.bear
    if (t > b.until) {
      // One stir in three is only a dream.
      if (b.mode === 'sleep') {
        this.set('stir', STIR * (0.75 + Math.random() * 0.6))
        sfx('tick')
      } else if (b.mode === 'stir' && Math.random() < 0.68) {
        this.set('awake', 1.1 + Math.random() * 0.9)
        this.pop('Awake!', { size: 40, color: C.red, hold: 0.3 })
        this.shake(4)
        buzz(30)
      } else this.sleep()
    }
    const home = []
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (t - p.caught < 1.3) {
        p.v = 0
        p.y += (HOME - p.y) * Math.min(1, dt * 5)
        continue
      }
      const want = p.ids.size ? PACE : 0
      p.v += (want - p.v) * Math.min(1, dt / SLIDE * (want ? 0.8 : 1))
      if (p.v < 3) p.v = 0
      p.y += p.v * dt * (p.pot ? -1 : 1)
      p.step += p.v * dt
      if (!p.pot && p.y >= this.far - 26) {
        p.y = this.far - 26
        p.pot = true
        const q = this.sp(this.W / 2, p.y, pl)
        this.spark(q.x, q.y, 0.8, '#FFC02E')
        this.pop('Got it! Go home!', { players: [pl], size: 28, color: C.yellow, hold: 0.4 })
        sfx('go')
      }
      p.y = Math.max(HOME, p.y)
      // A breath of grace as the eyes open.
      if (b.mode === 'awake' && t - b.t > 0.14 && p.v > 14 && (p.y > HOME + 4)) this.caught(pl)
      else if (p.pot && p.y <= HOME) home.push(pl)
    }
    for (const pl of home) {
      const p = this.p[pl], q = this.sp(this.W / 2, HOME, pl)
      p.pot = false
      this.score[pl]++
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.yellow, '#FFC02E'], 26)
      this.pop('Yum!', { players: [pl], size: 46, color: C.yellow })
      buzz(30)
    }
    const s = this.score
    if (s[0] >= WIN || s[1] >= WIN) this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
  }

  caught(pl) {
    const p = this.p[pl], q = this.sp(this.W / 2, p.y, pl)
    p.caught = this.time
    p.pot = false
    p.v = 0
    this.puff(q.x, q.y, '#FFF6E4', 16, 10)
    this.pop('Caught!', { players: [pl], size: 48, color: C.red })
    sfx('boom')
    buzz(40)
  }
}
