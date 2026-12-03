// Tightrope: lean left or right to stay on the rope. The straighter you are, the faster you walk; gusts push both the
// same way. First across 3 times.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { THREE, View3D, blob, outline, puck, toon } from '../three-kit.js'

const WIN = 3, START = 140, PULL = 2.5, LEAN = 4.6, FALL = 1.05, CROSS = 5.6, DOWN = 1.3

export class Tightrope extends Scene {
  get hint() { return 'Hold left or right to lean · stay straight to walk faster' }

  build() {
    this.score = [0, 0]
    this.goal = this.H - 46
    this.pace = (this.goal - START) / CROSS
    this.p = PLAYERS.map(() => ({ y: START, a: 0, v: 0, fingers: new Map(), lean: 0, fell: -9, side: 1, won: -9 }))
    this.gust = { at: 4, dir: 1, until: -9 }
    this.seed = Math.random() * 9
    this.running = false
  }

  begin() { this.running = true }

  get crowd() { return [[44, this.W]] }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // A safety net far below.
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(this.W / 2 - 104, START - 12, 208, this.goal - START + 4, 24)
      ctx.fillStyle = PLAYER_COLOR[pl] + '22'
      ctx.fill()
      ctx.clip()
      for (let i = -12; i < 34; i++) {
        seg(ctx, this.W / 2 - 130 + i * 16, START - 20, this.W / 2 + 130 + i * 16, START + 300, 'rgba(120,80,40,0.13)', 2)
        seg(ctx, this.W / 2 + 130 - i * 16, START - 20, this.W / 2 - 130 - i * 16, START + 300, 'rgba(120,80,40,0.13)', 2)
      }
      ctx.restore()
      ctx.beginPath()
      ctx.roundRect(this.W / 2 - 104, START - 12, 208, this.goal - START + 4, 24)
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(120,80,40,0.3)'
      ctx.stroke()
    })
  }

  build3D() {
    const v = new View3D(this)
    for (const pl of PLAYERS) {
      v.at(v.add(puck(PLAYER_COLOR[pl], 34, 36)), this.sp(this.W / 2, START - 22, pl))
      v.wall('#B4773F', this.sp(this.W / 2, START - 10, pl), this.sp(this.W / 2, this.goal + 10, pl), 5, 34)
    }
    // Both ropes lead to the platform in the middle.
    const top = puck('#FFC93D', 44, 40)
    v.at(v.add(top), { x: this.w / 2, y: this.midY })
    const star = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 13 : 28
      star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    this.star3 = v.add(new THREE.Mesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#FFFDF7', side: THREE.DoubleSide })))
    this.star3.rotation.x = -Math.PI / 2
    v.at(this.star3, { x: this.w / 2, y: this.midY }, 41)
    this.walkers3 = PLAYERS.map(pl => {
      const g = new THREE.Group(), b = blob(PLAYER_COLOR[pl], 22, this.angle(pl)), tilt = new THREE.Group()
      const pole = outline(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 156, 12), toon('#FFFDF7')), [1.45, 1.02, 1.45])
      pole.rotation.z = Math.PI / 2
      pole.position.set(0, 30, pl ? 16 : -16)
      pole.castShadow = true
      tilt.add(b, pole)
      for (const k of [-1, 1]) {
        const tip = outline(new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), toon(PLAYER_COLOR[pl])), [1.16, 1.16, 1.16])
        tip.position.set(k * 78, 30, pl ? 16 : -16)
        tip.castShadow = true
        tilt.add(tip)
      }
      tilt.position.y = 34
      g.add(tilt)
      g.tilt = tilt
      g.blob = b
      g.tick = b.tick
      return v.add(g)
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.walkers3[pl], f = t - p.fell, down = f < DOWN, step = Math.sin(p.y * 0.22)
      const sway = this.sv(1, 0, pl).x, x = this.W / 2 + Math.sin(p.a) * 13 + (down ? p.side * Math.min(1, f * 2.5) * 62 : 0)
      v.at(m, this.sp(x, p.y, pl), down ? 20 - Math.min(1, f * 2.5) * 46 + Math.abs(Math.sin(f * 8)) * 20 * Math.max(0, 1 - f) : Math.abs(step) * 4)
      m.tilt.rotation.z = -p.a * 0.85 * sway
      m.tilt.rotation.y = step * 0.06
      m.blob.look(Math.sin(t * 2) * 0.3, pl ? 1 : -1)
      m.blob.sad(down)
    }
    this.star3.rotation.z = t * 0.5
    v.draw(ctx)
    const windy = t < this.gust.until, soon = !windy && this.gust.at - t < 0.8 && this.running
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      // The balance meter.
      const c = this.sp(this.W / 2, 26, pl), r = 62
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(this.angle(pl))
      ctx.lineCap = 'butt'
      const arc = (a, b, w, col) => {
        ctx.beginPath()
        ctx.arc(0, 0, r, a - Math.PI / 2, b - Math.PI / 2)
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      arc(-1.13, 1.13, 25, C.ink)
      arc(-1.08, 1.08, 17, '#FF5A6B')
      arc(-0.75, 0.75, 17, '#FFC93D')
      arc(-0.3, 0.3, 17, '#6CCB86')
      ctx.rotate(Math.max(-1.1, Math.min(1.1, p.a)))
      seg(ctx, 0, -18, 0, -r - 10, C.ink, 9)
      seg(ctx, 0, -18, 0, -r - 9, C.white, 4)
      circle(ctx, 0, -14, 10)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
      for (const k of [-1, 1]) {
        const q = this.sp(this.W / 2 + k * (this.W / 2 - 42), 38, pl), on = p.lean === k
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -36, -24, 72, 48, on ? '#FFE08A' : '#FFFDF7', { stroke: C.ink, line: 4, r: 20 })
        label(ctx, k < 0 ? '◀' : '▶', 0, 1, 22, { fill: PLAYER_COLOR[pl] })
        ctx.restore()
      }
    }
    if (soon) for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2, this.H * 0.56, pl)
      label(ctx, this.gust.dir > 0 === (pl === 0) ? 'Wind ▶▶' : '◀◀ Wind', q.x, q.y, 28, { angle: this.angle(pl), fill: '#BFE8FF', alpha: Math.floor(t * 8) % 2 ? 1 : 0.5 })
    }
    if (windy) {
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 4
      for (let i = 0; i < 14; i++) {
        const u = (t * 1.6 + i * 0.37) % 1, x = this.gust.dir > 0 ? u * (this.w + 120) - 60 : this.w + 60 - u * (this.w + 120), y = this.field.y + 90 + (i * 61) % (this.field.h - 180)
        ctx.beginPath()
        ctx.moveTo(x - 34, y)
        ctx.quadraticCurveTo(x, y - 8, x + 34, y)
        ctx.stroke()
      }
    }
    this.drawScore(ctx, this.score, this.H * 0.72, 22, 44)
  }

  touchDown(id, x, y, pl) { this.p[pl].fingers.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchMove(id, x, y, pl) { this.touchDown(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.p[pl].fingers.delete(id) }

  tick(dt) {
    if (!this.running || this.over) return
    const t = this.time
    if (t > this.gust.at) this.gust = { at: t + 3.6 + Math.random() * 3, dir: Math.random() < 0.5 ? 1 : -1, until: t + 0.75, was: this.gust.dir }
    // The arrow shown before a gust is the way it blows.
    const blow = t < this.gust.until ? this.gust.was : 0
    const done = []
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      p.lean = [...p.fingers.values()].reduce((a, b) => a + b, 0)
      p.lean = Math.sign(p.lean)
      if (t - p.won < 0.9) continue
      if (t - p.fell < DOWN) {
        p.a += (0 - p.a) * Math.min(1, dt * 4)
        if (t - p.fell + dt >= DOWN) Object.assign(p, { y: START, a: 0, v: 0 })
        continue
      }
      // Leaning is told by the player's own left and right; the wind blows the same way for the screen.
      const wind = blow * (pl ? -1 : 1) * 2.4, wobble = (Math.sin(t * 2.1 + this.seed) + Math.sin(t * 3.7 + this.seed * 2)) * (0.5 + this.score[pl] * 0.14)
      p.v += (p.a * PULL + p.lean * LEAN + wind + wobble - p.v * 0.5) * dt
      p.a += p.v * dt
      p.y += this.pace * Math.max(0.12, 1 - Math.abs(p.a) * 1.25) * dt
      if (Math.abs(p.a) > FALL) {
        p.fell = t
        p.side = Math.sign(p.a)
        p.v = 0
        this.pop('Whoa!', { players: [pl], size: 42, color: C.red, hold: 0.3 })
        sfx('splat')
        buzz(35)
      } else if (p.y >= this.goal) done.push(pl)
    }
    for (const pl of done) {
      const p = this.p[pl], q = this.sp(this.W / 2, this.goal, pl)
      this.score[pl]++
      p.won = t
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.pop('Across!', { players: [pl], size: 46, color: C.yellow })
      buzz(30)
      this.after(0.85, () => Object.assign(p, { y: START, a: 0, v: 0 }))
    }
    const s = this.score
    if (s[0] >= WIN || s[1] >= WIN) this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
  }
}
