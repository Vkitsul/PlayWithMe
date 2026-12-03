// Arm Wrestling: no mashing. A marker sweeps over your bar; tap when it is in the green to push. Miss and you give way.
// Pin the other hand twice.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'

const WIN = 2, GOOD = 0.12, GREAT = 0.2, MISS = 0.1

export class ArmWrestling extends Scene {
  get hint() { return 'Tap in the green to push · a miss costs you' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.reach = Math.min(this.W * 0.34, 128)
    this.state = 'wait'
    this.p = PLAYERS.map(() => ({ last: -1, said: null, flash: -9, ok: 0, strain: 0 }))
    this.fresh()
  }

  fresh() {
    /** 1 when Blue pins Red, on Blue's left; -1 when Red pins Blue, on Red's left. */
    this.pos = this.shown = 0
    this.sweep = 0
    this.phase = 0
    this.zone = 0.5
    this.p.forEach(p => Object.assign(p, { last: -1, strain: 0 }))
  }

  begin() { this.bout() }

  bout() {
    this.state = 'go'
    this.pop('Pull!', { size: 46, color: C.yellow, hold: 0.2 })
  }

  /** The marker, from 0 to 1 and back; the bars are the same for both. */
  get mark() { return 1 - Math.abs(1 - (this.phase % 2)) }
  get speed() { return 1.25 + Math.min(1.3, this.sweep * 0.05) }
  get half() { return Math.max(0.07, 0.13 - this.sweep * 0.0025) }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    const x = this.w / 2, y = this.midY, r = Math.min(this.W / 2 - 8, 178)
    circle(ctx, x, y + 10, r + 3)
    ctx.fillStyle = 'rgba(36,33,59,0.35)'
    ctx.fill()
    for (const [k, c] of [[3, C.ink], [-2, '#8A5A33'], [-12, '#C98A4B']]) {
      circle(ctx, x, y, r + k)
      ctx.fillStyle = c
      ctx.fill()
    }
    ctx.save()
    ctx.clip()
    for (let i = -6; i <= 6; i++) seg(ctx, x + i * 30, y - r, x + i * 30, y + r, 'rgba(110,60,20,0.22)', 3)
    ctx.restore()
    // The pads: each player pins the other on their own left.
    for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2 - this.reach, this.H, pl)
      box(ctx, q.x - 34, q.y - 40, 68, 80, 'rgba(36,33,59,0.3)', { r: 20 })
      box(ctx, q.x - 34, q.y - 44, 68, 80, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 20 })
      box(ctx, q.x - 25, q.y - 35, 50, 62, 'rgba(255,255,255,0.25)', { r: 14 })
    }
  }

  arm3(pl) {
    const g = new THREE.Group(), color = PLAYER_COLOR[pl]
    const put = (geo, c, grow = [1.12, 1.05, 1.12]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.castShadow = true
      g.add(m)
      return m
    }
    g.fore = put(new THREE.CylinderGeometry(15, 21, 1, 22), color, [1.14, 1, 1.14])
    g.band = put(new THREE.CylinderGeometry(19, 19, 13, 22), '#FFFDF7')
    g.hand = put(new THREE.SphereGeometry(23, 24, 18), color, [1.1, 1.1, 1.1])
    g.elbow = put(new THREE.SphereGeometry(22, 22, 16), color, [1.1, 1.1, 1.1])
    g.fingers = [0, 1, 2].map(() => put(new THREE.SphereGeometry(8, 14, 10), color, [1.16, 1.16, 1.16]))
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.arms3 = PLAYERS.map(pl => v.add(this.arm3(pl)))
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 46, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, tremble = this.state === 'go' ? Math.sin(t * 46) * 0.012 * (1 + Math.abs(this.shown) * 2) : 0
    const k = Math.max(-1, Math.min(1, this.shown + tremble)), a = k * 1.35
    // The clasped hands swing in an arc over the table, towards Blue's left when Blue is winning.
    const hand = new THREE.Vector3(-Math.sin(a) * this.reach, 26 + Math.cos(a) * 78, 0)
    PLAYERS.forEach(pl => {
      const m = this.arms3[pl], s = pl ? -1 : 1, p = this.p[pl], elbow = new THREE.Vector3(s * 34, 20, s * 92), grip = hand.clone().add(new THREE.Vector3(s * 7, 0, s * 11))
      m.elbow.position.copy(elbow)
      m.hand.position.copy(grip)
      const d = grip.clone().sub(elbow), len = d.length()
      m.fore.scale.set(1, len, 1)
      m.fore.position.copy(elbow).addScaledVector(d, 0.5)
      m.fore.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
      m.band.position.copy(elbow).addScaledVector(d, 0.72)
      m.band.quaternion.copy(m.fore.quaternion)
      m.fingers.forEach((f, i) => f.position.set(grip.x - s * 18 + (i - 1) * 3 * s, grip.y + 14 - i * 8, grip.z - s * 12 + i * s * 5))
      const b = this.blobs3[pl], win = this.over && this.won === pl, lean = s * k * 18
      b.look(hand.x, -s * 60)
      v.at(b, this.sp(this.W / 2 + 4 + lean * s, Math.max(150, this.H - 168) - (this.state === 'go' ? Math.sin(t * 40) * 1 : 0), pl), win ? Math.abs(Math.sin(t * 8)) * 26 : 0)
      const size = 1 + p.strain * 0.12
      b.scale.set(size, 1 / size, size)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) this.drawBar(ctx, pl, t)
    this.drawScore(ctx, this.score, 122, 22, 48)
  }

  drawBar(ctx, pl, t) {
    const p = this.p[pl], w = this.W - 56, q = this.sp(this.W / 2, 64, pl), z = this.zone, h = this.half
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    const age = t - p.flash, shake = age < 0.25 && !p.ok ? Math.sin(age * 70) * 5 : 0
    ctx.translate(shake, 0)
    box(ctx, -w / 2, -18, w, 46, C.ink, { r: 23 })
    box(ctx, -w / 2, -23, w, 46, '#FF8A96', { stroke: C.ink, line: 5, r: 23 })
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-w / 2 + 3, -20, w - 6, 40, 20)
    ctx.clip()
    const at = k => -w / 2 + 22 + k * (w - 44)
    ctx.fillStyle = '#FFD95C'
    ctx.fillRect(at(z - h * 1.7), -20, at(z + h * 1.7) - at(z - h * 1.7), 40)
    ctx.fillStyle = '#5ED67A'
    ctx.fillRect(at(z - h), -20, at(z + h) - at(z - h), 40)
    ctx.fillStyle = '#2FA05A'
    ctx.fillRect(at(z - h * 0.4), -20, at(z + h * 0.4) - at(z - h * 0.4), 40)
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillRect(-w / 2, -20, w, 12)
    ctx.restore()
    if (this.state === 'go') {
      const x = at(this.mark), used = p.last === Math.floor(this.phase)
      ctx.globalAlpha = used ? 0.45 : 1
      box(ctx, x - 7, -31, 14, 62, '#FFFDF7', { stroke: C.ink, line: 5, r: 7 })
      ctx.globalAlpha = 1
    }
    if (age < 0.5) label(ctx, p.said, 0, -44 - age * 22, 26, { fill: p.ok ? C.yellow : C.red, alpha: 1 - age * 2 })
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], turn = Math.floor(this.phase)
    // One tap per sweep.
    if (this.state !== 'go' || this.over || p.last === turn) return
    p.last = turn
    const d = Math.abs(this.mark - this.zone), h = this.half, push = d < h * 0.4 ? GREAT : d < h ? GOOD : d < h * 1.7 ? GOOD * 0.4 : -MISS
    this.pos += (pl ? -1 : 1) * push * (1 + this.sweep * 0.02)
    p.said = push === GREAT ? 'Perfect!' : push === GOOD ? 'Good!' : push > 0 ? 'So-so' : 'Miss!'
    p.ok = push > 0 ? 1 : 0
    p.flash = this.time
    p.strain = push > 0 ? 1 : 0
    if (push > 0) {
      const c = { x: this.w / 2 - Math.sin(this.shown * 1.35) * this.reach, y: this.midY }
      this.spark(c.x, c.y, push * 5, PLAYER_COLOR[pl])
      this.shake(push * 18)
      sfx(push === GREAT ? 'big' : 'hit')
      buzz(push === GREAT ? 24 : 14)
    } else {
      sfx('splat')
      buzz(30)
    }
  }

  tick(dt) {
    this.shown += (this.pos - this.shown) * Math.min(1, dt * 9)
    for (const p of this.p) p.strain *= Math.exp(-4 * dt)
    if (this.state !== 'go' || this.over) return
    const before = Math.floor(this.phase)
    this.phase += this.speed * dt
    if (Math.floor(this.phase) !== before) {
      this.sweep++
      // The sweet spot moves after every sweep.
      const old = this.zone
      do this.zone = 0.2 + Math.random() * 0.6
      while (Math.abs(this.zone - old) < 0.12)
    }
    if (Math.abs(this.pos) < 1) return
    const w = this.pos > 0 ? 0 : 1, q = this.sp(this.W / 2 - this.reach, this.H, w)
    this.state = 'pinned'
    this.pos = w ? -1 : 1
    this.score[w]++
    this.after(0.25, () => {
      this.confetti(q.x, q.y, [PLAYER_COLOR[w], C.yellow, C.white], 40)
      this.shake(12)
      sfx('boom')
      this.pop('Pinned!', { players: [w], size: 46, color: C.yellow })
      this.pop('Ouch!', { players: [other(w)], size: 40, color: C.red })
      buzz(40)
      if (this.score[w] >= WIN) return this.after(0.6, () => this.finish(w))
      this.after(1.6, () => {
        this.fresh()
        this.bout()
      })
    })
  }
}
