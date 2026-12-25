// Balloon Pump: both hold to pump up a balloon and let go in time. Both balloons burst at the same hidden size, so
// the bigger one that is still whole wins the round; close to the limit counts double. First to 6.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import { THREE, View3D, ball, blob, block, puck, outline, toon } from '../three-kit.js'

const WIN = 6, GROW = 0.27, CLOSE = 0.06, ROUND = 9

export class BalloonPump extends Scene {
  get hint() { return 'Hold to pump · let go before it bursts · the biggest wins' }

  build() {
    this.score = [0, 0]
    this.maxR = Math.min(this.W * 0.37, this.H * 0.31)
    this.reset()
    this.phase = 'wait'
  }

  reset() {
    this.b = PLAYERS.map(() => ({ size: 0, id: null, locked: false, burst: 0, at: -9 }))
    this.limit = 0.34 + Math.random() * 0.66
    // It starts to tremble some time before the limit, and sometimes for no reason.
    this.tell = this.limit - 0.05 - Math.random() * 0.17
    this.bluff = Math.random() < 0.3 ? this.limit * (0.35 + Math.random() * 0.3) : null
  }

  begin() { this.round() }

  round() {
    this.reset()
    this.phase = 'pump'
    this.t0 = this.time
    this.pop('Pump!', { size: 44, color: C.yellow, hold: 0.3 })
  }

  drawStatic(ctx) {
    const { w, h } = this
    this.ground(ctx, 'sky')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // Far hills, trees and a string of flags.
      for (const [x, y, rx, ry, c] of [[this.W * 0.12, -10, this.W * 0.5, 130, '#8FD3C4'], [this.W * 0.92, -14, this.W * 0.46, 112, '#7CC4B4'], [this.W * 0.5, -20, this.W * 0.6, 96, '#9BDCAE']]) {
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        ctx.fillStyle = c
        ctx.fill()
      }
      for (const x of [26, this.W - 30]) {
        box(ctx, x - 4, 34, 8, 34, '#9C6A3B', { stroke: C.ink, line: 3, r: 3 })
        for (const [dx, dy, r] of [[-15, 76, 16], [15, 76, 16], [0, 92, 20]]) disc(ctx, x + dx, dy, r, '#4FAE57', 4, false)
        for (const [dx, dy, r] of [[-14, 77, 12], [14, 77, 12], [0, 88, 18], [-6, 97, 6]]) disc(ctx, x + dx, dy, r, r === 6 ? '#8AD67F' : '#4FAE57', 0, false)
      }
      ctx.beginPath()
      ctx.moveTo(-14, this.H - 8)
      ctx.quadraticCurveTo(this.W / 2, this.H - 44, this.W + 14, this.H - 8)
      ctx.lineWidth = 3
      ctx.stroke()
      for (let i = 0; i < 12; i++) {
        const u = (i + 0.5) / 12, x = -14 + u * (this.W + 28), y = this.H - 8 - 72 * u * (1 - u)
        ctx.beginPath()
        ctx.moveTo(x - 10, y)
        ctx.lineTo(x + 10, y)
        ctx.lineTo(x, y - 17)
        ctx.closePath()
        ctx.fillStyle = ['#FF6B7A', '#FFC93D', '#6CCB86', '#B98CFF'][i % 4]
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.ellipse(this.W / 2, -this.field.y, this.W * 0.75, this.field.y + 70, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#7CCB6A'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (let i = 0; i < 12; i++) seg(ctx, 20 + i * 32, 10 + ((i * 17) % 30), 20 + i * 32, 18 + ((i * 17) % 30), 'rgba(36,110,50,0.45)', 3)
    })
    box(ctx, 0, this.midY - 3, w, 6, C.ink)
  }

  build3D() {
    const v = new View3D(this, { floor: true })
    this.sets = PLAYERS.map(pl => {
      const turn = this.angle(pl), color = ['#FF8FB5', '#FFC93D'][pl]
      const balloon = new THREE.Group(), body = ball(color, 50), face = new THREE.Group()
      body.body.scale.set(1, 1, 1.12)
      const knot = outline(new THREE.Mesh(new THREE.ConeGeometry(9, 16, 12), toon(color)), [1.2, 1.15, 1.2])
      knot.rotation.x = -Math.PI / 2
      knot.position.set(0, 45, 62)
      const white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), ink = new THREE.MeshBasicMaterial({ color: C.ink })
      const eyes = [-1, 1].map(k => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 10), white), dot = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8), ink)
        eye.scale.y = 0.4
        eye.position.set(k * 13, 98, -4)
        dot.position.y = 6
        eye.add(dot)
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: '#FF7A9A' }))
        cheek.scale.set(1.2, 0.3, 0.7)
        cheek.position.set(k * 24, 93, 9)
        face.add(eye, cheek)
        return eye
      })
      const smile = new THREE.Mesh(new THREE.TorusGeometry(6, 1.8, 6, 14, Math.PI), ink)
      smile.rotation.x = Math.PI / 2
      smile.position.set(0, 98, 8)
      const gape = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), ink)
      gape.scale.set(0.9, 0.3, 1.1)
      gape.position.set(0, 97, 12)
      face.add(smile, gape)
      balloon.add(body, knot, face)
      balloon.rotation.y = turn
      v.add(balloon)
      const base = v.add(puck('#E25555', 17, 24)), handle = v.add(block('#3B3F5C', 46, 9, 12)), rod = v.add(puck('#FFFDF7', 4, 22))
      const pumper = v.add(blob(PLAYER_COLOR[pl], 21, turn))
      return { balloon, eyes, smile, gape, base, handle, rod, pumper }
    })
    return v
  }

  radius(b) { return 24 + Math.min(1.05, b.size) * (this.maxR - 24) }

  /** How much a balloon trembles now, 0 to 1. */
  nerves(b) {
    if (b.locked || b.burst) return 0
    if (b.size > this.tell) return Math.min(1, 0.3 + (b.size - this.tell) / Math.max(0.05, this.limit - this.tell))
    return this.bluff !== null && Math.abs(b.size - this.bluff) < 0.05 ? 0.6 : 0
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const b = this.b[pl], s = this.sets[pl], r = this.radius(b), n = this.nerves(b), pumping = b.id !== null && !b.locked && !b.burst && this.phase === 'pump'
      const shake = n * Math.sin(t * 60) * 3.2, stroke = pumping ? Math.abs(Math.sin(t * 13)) : 0
      const sway = b.locked ? Math.sin(t * 2.2 + pl) * 5 : 0
      v.at(s.balloon, this.sp(this.W / 2 + shake + sway, 96 + r * 1.1, pl), b.locked ? 14 : 2)
      const k = (r / 50) * (1 + stroke * 0.025), pop = Math.max(0, 1 - (t - b.at) / 0.25)
      s.balloon.scale.set(k * (1 + pop * 0.08), k, k * (1 - pop * 0.06))
      s.balloon.visible = !b.burst
      const scared = n > 0.2
      s.smile.visible = !scared
      s.gape.visible = scared
      for (const e of s.eyes) e.scale.z = t % 3.1 < 0.12 ? 0.15 : scared ? 1.25 : 1
      v.at(s.base, this.sp(this.W / 2, 66, pl))
      v.at(s.rod, this.sp(this.W / 2, 66, pl), 22 + (1 - stroke) * 10)
      v.at(s.handle, this.sp(this.W / 2, 66, pl), 40 + (1 - stroke) * 14)
      s.handle.rotation.y = this.angle(pl)
      v.at(s.pumper, { ...this.sp(this.W / 2, 28 - stroke * 3, pl), vx: 0, vy: 0 }, (1 - stroke) * 6)
      const q = this.sp(this.W / 2, this.H, pl)
      s.pumper.look(0, q.y - this.sp(0, 28, pl).y)
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, 20, 24, 108)
    if (this.phase === 'pump') this.drawClock(ctx, Math.max(0, ROUND - (t - this.t0)), ROUND, this.W - 40, 22, 17)
  }

  touchDown(id, x, y, pl) {
    const b = this.b[pl]
    if (this.phase === 'pump' && !b.locked && !b.burst && b.id === null) b.id = id
  }

  touchUp(id, x, y, pl) {
    const b = this.b[pl]
    if (b.id !== id) return
    b.id = null
    // A slip of the finger does not count as letting go.
    if (this.phase === 'pump' && b.size > 0.06) this.lock(pl)
  }

  lock(pl) {
    const b = this.b[pl]
    if (b.locked || b.burst) return
    b.locked = true
    b.at = this.time
    this.pop('Safe!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.85 }, size: 30, color: C.yellow, hold: 0.4 })
    sfx('go')
    buzz(14)
  }

  tick(dt) {
    if (this.phase !== 'pump') return
    for (const pl of PLAYERS) {
      const b = this.b[pl]
      // A finger already down when the round begins counts too.
      if (b.id === null && !b.locked && !b.burst) for (const [id, who] of this.owner) if (who === pl) b.id = id
      if (b.id === null || b.locked || b.burst) continue
      b.size += GROW * dt
      const beat = Math.floor(this.time * 4.2)
      if (b.beat !== beat) {
        b.beat = beat
        sfx('tick')
      }
      if (b.size >= this.limit) this.burst(pl)
    }
    if (this.time - this.t0 > ROUND) for (const pl of PLAYERS) if (!this.b[pl].burst) this.lock(pl)
    if (this.b.every(b => b.locked || b.burst)) this.judge()
  }

  burst(pl) {
    const b = this.b[pl], r = this.radius(b), p = this.sp(this.W / 2, 96 + r * 1.1, pl), color = ['#FF8FB5', '#FFC93D'][pl]
    b.burst = 1
    this.puff(p.x, p.y, color, r * 0.8, 10)
    this.spark(p.x, p.y, 2, color)
    this.pop('BANG!', { players: [pl], size: 54, color: C.white, burst: C.red, hold: 0.5 })
    this.shake(12)
    sfx('boom')
    buzz(55)
  }

  judge() {
    this.phase = 'show'
    const size = this.b.map(b => (b.burst ? -1 : b.size)), tie = Math.abs(size[0] - size[1]) < 0.006
    this.after(0.8, () => {
      const pl = size[0] > size[1] ? 0 : 1
      if (tie) this.pop(size[0] < 0 ? 'Both burst!' : 'Same size!', { size: 36 })
      else {
        const close = size[pl] > this.limit - CLOSE
        this.score[pl] = Math.min(WIN, this.score[pl] + (close ? 2 : 1))
        this.pop(close ? 'So close! +2' : '+1', { players: [pl], size: close ? 42 : 52, color: C.yellow, hold: 0.7 })
        this.pop(size[other(pl)] < 0 ? 'Too much!' : 'Too small!', { players: [other(pl)], size: 34, hold: 0.7 })
        const p = this.sp(this.W / 2, this.H * 0.5, pl)
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 28)
        buzz(25)
        if (this.score[pl] >= WIN) return this.finish(pl)
      }
      this.after(1.6, () => this.round())
    })
  }
}
