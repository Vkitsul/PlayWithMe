// Log Roll: two on one floating log. Every step moves you and spins the log under the other. Stay on. First to three.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, canvasTexture, outline, toon } from '../three-kit.js'

const WIN = 3, STEP = 0.15, KICK = 0.34, DRAG = 2.6, WAIT = 0.13, R = 27

export class LogRoll extends Scene {
  get hint() { return 'Tap left or right to step · stay on the log' }

  build() {
    this.score = [0, 0]
    this.thick = Math.min(62, this.W * 0.16)
    this.spin = 0
    this.drops = []
    this.state = 'wait'
    this.p = PLAYERS.map(() => ({ x: 0, off: null, stepAt: -9, side: 1, foot: 0 }))
    this.fresh()
  }

  fresh() {
    this.p.forEach(p => Object.assign(p, { x: 0, off: null, stepAt: -9, foot: 0 }))
    /** Speed of the top of the log towards the right of the screen, in log widths a second. */
    this.roll = 0
    this.age = 0
    this.gust = 2.5
  }

  begin() { this.bout(true) }

  bout(first) {
    this.state = 'go'
    this.t0 = this.time
    if (!first) this.pop('Roll!', { size: 46, color: C.yellow, hold: 0.2 })
  }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    const g = ctx.createLinearGradient(0, 0, this.w, 0)
    for (const [k, c] of [[0, 'rgba(40,140,200,0)'], [0.2, 'rgba(40,140,200,0.85)'], [0.8, 'rgba(40,140,200,0.85)'], [1, 'rgba(40,140,200,0)']]) g.addColorStop(k, c)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, this.w, this.h)
  }

  build3D() {
    const v = new View3D(this, { floor: false }), r = this.thick, len = this.field.h * 0.8
    const bark = canvasTexture(512, 512, (c, w, h) => {
      c.fillStyle = '#A8693A'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? '#B97A47' : '#98592D'
        c.fillRect((i * w) / 16, 0, w / 16 - 4, h)
      }
      c.fillStyle = '#7A4522'
      for (let i = 0; i < 26; i++) c.fillRect((i * 197) % w, (i * 131) % h, 9, 46)
      for (let i = 0; i < 5; i++) {
        c.beginPath()
        c.ellipse(60 + ((i * 211) % 400), 60 + ((i * 97) % 400), 17, 25, 0, 0, 7)
        c.fillStyle = '#7A4522'
        c.fill()
        c.beginPath()
        c.ellipse(60 + ((i * 211) % 400), 60 + ((i * 97) % 400), 8, 13, 0, 0, 7)
        c.fillStyle = '#C98A4B'
        c.fill()
      }
    })
    const end = canvasTexture(128, 128, (c, w) => {
      c.fillStyle = '#F0C88E'
      c.fillRect(0, 0, w, w)
      c.strokeStyle = '#B97A47'
      c.lineWidth = 5
      for (let i = 1; i < 5; i++) {
        c.beginPath()
        c.arc(w / 2, w / 2, i * 13, 0, 7)
        c.stroke()
      }
    })
    const side = toon('#FFFFFF', { map: bark }), cap = toon('#FFFFFF', { map: end })
    this.log3 = new THREE.Group()
    const m = outline(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 40), [side, cap, cap]), [1.07, 1.015, 1.07])
    m.castShadow = true
    m.rotation.x = Math.PI / 2
    this.log3.add(m)
    // A band in each color, so the spin is easy to read.
    for (const pl of PLAYERS) for (const k of [0.46, 0.2]) {
      const b = new THREE.Mesh(new THREE.TorusGeometry(r + 0.5, 4.5, 8, 40), toon(PLAYER_COLOR[pl]))
      b.position.z = (pl ? -1 : 1) * len * k
      this.log3.add(b)
    }
    // Stubs of branches.
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7, s = outline(new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 16, 14), toon('#98592D')), [1.3, 1.1, 1.3])
      s.position.set(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), (i - 1.5) * 26)
      s.rotation.z = a - Math.PI / 2
      this.log3.add(s)
    }
    v.add(this.log3)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    return v
  }

  spot(pl) { return this.sp(this.W / 2, this.H * 0.5, pl) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, r = this.thick, len = this.field.h * 0.8
    // Water around the log: foam and rings.
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1, y = this.midY + ((i * 71 + t * 14) % len) - len / 2, x = this.w / 2 + s * (r + 10 + Math.sin(t * 2 + i) * 4)
      ctx.beginPath()
      ctx.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fill()
    }
    box(ctx, this.w / 2 - r - 14, this.midY - len / 2 - 10, r * 2 + 28, len + 20, 'rgba(20,70,130,0.3)', { r: 30 })
    this.drops = this.drops.filter(d => t - d.t0 < 1.1)
    for (const d of this.drops) for (const k of [0, 0.25]) {
      const a = t - d.t0 - k
      if (a < 0) continue
      circle(ctx, d.x, d.y, 10 + a * 70)
      ctx.lineWidth = 5
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.8 - a)})`
      ctx.stroke()
    }
    this.log3.rotation.z = -this.spin
    this.log3.position.y = r * 0.35
    PLAYERS.forEach(pl => {
      const p = this.p[pl], b = this.blobs3[pl], q = this.spot(pl), k = Math.max(-1.15, Math.min(1.15, p.x)), s = pl ? -1 : 1
      let x = Math.sin(k * 1.1) * r * 0.95, y = r * 0.35 + Math.cos(k * 1.1) * r, tilt = -k * 0.75
      if (p.off !== null) {
        const a = t - p.off
        x += Math.sign(p.x) * a * 190
        y += a * 130 - a * a * 620
        tilt -= Math.sign(p.x) * a * 5
        b.visible = y > -R
        b.scale.setScalar(1)
      } else {
        b.visible = true
        const hop = Math.max(0, 1 - (t - p.stepAt) / 0.16)
        y += Math.sin(hop * Math.PI) * 10
        const w = this.over && this.won === pl ? Math.abs(Math.sin(t * 8)) : 0
        y += w * 22
        b.scale.setScalar(1 + w * 0.06)
      }
      b.rotation.set(0, 0, tilt)
      b.sad(Math.abs(k) > 0.65 && !this.over)
      b.look(-k * 40 + s * 0.01, -s * 40)
      v.at(b, { x: q.x + x, y: q.y }, y)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) this.drawMeter(ctx, pl, t)
    this.drawScore(ctx, this.score, this.H - 26, 24, 42)
  }

  /** The balance bar near each player: the closer to an end, the closer to the water. */
  drawMeter(ctx, pl, t) {
    const q = this.sp(this.W / 2, 34, pl), p = this.p[pl], s = pl ? -1 : 1, w = this.W - 130, k = Math.max(-1, Math.min(1, p.x * s)), bad = Math.abs(k) > 0.65
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    box(ctx, -w / 2, -11, w, 30, C.ink, { r: 15 })
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0)
    for (const [u, c] of [[0, '#FF6B7A'], [0.2, '#FFC93D'], [0.4, '#5ED67A'], [0.6, '#5ED67A'], [0.8, '#FFC93D'], [1, '#FF6B7A']]) g.addColorStop(u, c)
    box(ctx, -w / 2, -15, w, 30, g, { stroke: C.ink, line: 5, r: 15 })
    box(ctx, -w / 2 + 8, -11, w - 16, 8, 'rgba(255,255,255,0.35)', { r: 4 })
    const shake = bad && this.state === 'go' ? Math.sin(t * 50) * 2 : 0
    circle(ctx, k * (w / 2 - 16) + shake, 0, 18)
    ctx.fillStyle = PLAYER_COLOR[pl]
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    // Two footprints: where to tap.
    for (const side of [-1, 1]) {
      const lit = t - p.stepAt < 0.15 && p.side === side
      label(ctx, side < 0 ? '◀' : '▶', side * (w / 2 + 31), 0, lit ? 38 : 30, { fill: lit ? C.yellow : C.white })
    }
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], t = this.time
    if (this.state !== 'go' || this.over || p.off !== null || t - p.stepAt < WAIT) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1, d = side * (pl ? -1 : 1)
    p.side = side
    p.stepAt = t
    p.x += d * STEP
    this.roll -= d * KICK
    sfx('tick')
    buzz(6)
  }

  tick(dt) {
    this.spin += (this.roll * dt) * 1.4
    if (this.state !== 'go' || this.over) return
    this.age += dt
    this.roll *= Math.exp(-DRAG * dt)
    // The river gives the log a shove now and then, stronger as time goes by.
    this.gust -= dt
    if (this.gust <= 0) {
      this.gust = 1.1 + Math.random() * 1.2
      this.roll += (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.min(0.9, this.age * 0.03))
      sfx('beat')
    }
    const slip = 0.75 + Math.min(1.8, this.age * 0.05)
    for (const p of this.p) p.x += (this.roll + p.x * slip) * dt
    const out = PLAYERS.filter(pl => Math.abs(this.p[pl].x) > 1)
    if (!out.length) return
    this.state = 'splash'
    if (out.length === 1) this.score[other(out[0])]++
    for (const pl of out) {
      const p = this.p[pl], q = this.spot(pl), x = q.x + Math.sign(p.x) * (this.thick + 70)
      p.off = this.time
      this.after(0.45, () => {
        this.puff(x, q.y, '#DFF6FF', 16, 14)
        this.drops.push({ x, y: q.y, t0: this.time })
        sfx('splash')
        this.shake(8)
      })
      this.pop('Splash!', { players: [pl], size: 44, color: C.red })
      buzz(40)
    }
    if (out.length === 1) this.pop('Still on!', { players: [other(out[0])], size: 42, color: C.yellow })
    const w = PLAYERS.find(pl => this.score[pl] >= WIN)
    if (w !== undefined) return this.after(0.9, () => this.finish(w))
    this.after(1.8, () => {
      this.fresh()
      this.bout()
    })
  }
}
