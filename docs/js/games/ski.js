// Ski Race: both ski the same slope, each in their half. Slide to steer; gates speed you up, missed ones and trees
// slow you down. First to the finish wins.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { THREE, View3D, Pieces, blob, outline, toon } from '../three-kit.js'

const LENGTH = 8600, SKI_Y = 78, GATE_W = 96, R = 18, BASE = 285, TOP = 400, STEER = 330
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class SkiRace extends Scene {
  get hint() { return 'Slide to steer · through the gates, around the trees' }

  build() {
    const { W } = this
    this.p = PLAYERS.map(() => ({ x: W / 2, d: 0, v: 0, vx: 0, want: W / 2, id: null, fall: -9, done: new Set(), trail: [] }))
    this.items = []
    let side = Math.random() < 0.5 ? -1 : 1
    for (let d = 520; d < LENGTH - 300; d += 300) {
      const gate = { kind: 'gate', d, x: W / 2 + side * W * (0.08 + Math.random() * 0.2) }
      this.items.push(gate)
      side = Math.random() < 0.75 ? -side : side
      // Trees and rocks between this gate and the next, away from the way through.
      for (let k = 0; k < 2; k++) {
        const x = 22 + Math.random() * (W - 44)
        if (Math.abs(x - gate.x) > 62) this.items.push({ kind: Math.random() < 0.7 ? 'tree' : 'rock', d: d + 70 + k * 80 + Math.random() * 40, x })
      }
      // The edges of the forest.
      for (const e of [4, W - 4]) this.items.push({ kind: 'tree', d: d + 40 + Math.random() * 200, x: e, soft: true })
    }
    this.items.sort((a, b) => a.d - b.d)
    this.running = false
  }

  begin() {
    this.running = true
    for (const p of this.p) p.v = 120
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#F1F8FF'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  /** Local height at which something at distance `d` is seen by player `p`. */
  yOf(p, d) { return SKI_Y + d - p.d }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.skiers3 = PLAYERS.map(pl => {
      const g = new THREE.Group(), m = blob(PLAYER_COLOR[pl], R, 0)
      for (const k of [-1, 1]) {
        const ski = outline(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 58), toon('#FFC93D')), [1.4, 1.6, 1.06])
        ski.position.set(k * 10, 2, 0)
        ski.castShadow = true
        const pole = outline(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 34, 8), toon('#3B3F5C')), [1.7, 1.02, 1.7])
        pole.position.set(k * 25, 14, 8)
        pole.rotation.x = 1.2
        g.add(ski, pole)
      }
      g.add(m)
      g.blob = m
      m.position.y = 3
      return v.add(g)
    })
    for (const s of this.skiers3) v.ticks.push(s.blob.tick)
    this.pool3 = new Pieces(v, key => {
      const g = new THREE.Group(), lean = new THREE.Group()
      // Leaning away from the skier, so trees and flags show their sides and not only their tops.
      lean.rotation.x = key === 'rock' ? 0 : -0.75
      g.add(lean)
      const part = (geo, color, x, y, z, grow = [1.1, 1.08, 1.1]) => {
        const m = outline(new THREE.Mesh(geo, toon(color)), grow)
        m.position.set(x, y, z)
        m.castShadow = true
        lean.add(m)
        return m
      }
      if (key === 'tree') {
        part(new THREE.CylinderGeometry(5, 6, 16, 10), '#8A5A33', 0, 8, 0)
        part(new THREE.ConeGeometry(25, 32, 14), '#2F8F5B', 0, 28, 0)
        part(new THREE.ConeGeometry(20, 28, 14), '#3BA86C', 0, 46, 0)
        part(new THREE.ConeGeometry(14, 22, 14), '#55C084', 0, 62, 0)
        part(new THREE.ConeGeometry(7, 11, 14), '#FFFFFF', 0, 70, 0)
      } else if (key === 'rock') {
        part(new THREE.IcosahedronGeometry(17, 0), '#9AA3B8', 0, 8, 0)
        part(new THREE.IcosahedronGeometry(9, 0), '#FFFFFF', -2, 19, -3)
      } else {
        const color = key === 'done' ? '#8FE0A8' : key === 'red' ? '#FF5A6B' : '#3E8BFF'
        for (const k of [-1, 1]) {
          part(new THREE.CylinderGeometry(3, 3, 46, 10), '#FFFDF7', (k * GATE_W) / 2, 23, 0, [1.5, 1.04, 1.5])
          part(new THREE.BoxGeometry(22, 17, 3), color, (k * GATE_W) / 2 + k * 12, 38, 0, [1.14, 1.16, 1.6])
        }
      }
      return g
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, { W, H, field: f } = this
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, pl ? 0 : this.midY, this.w, this.h / 2)
      ctx.clip()
      this.local(ctx, pl, () => {
        // Snow with the piste's grooming running past.
        for (let y = -((p.d * 1) % 56) - f.y; y < H + 20; y += 56) box(ctx, -20, y, W + 40, 28, '#E6F2FD')
        for (let i = 0; i < 26; i++) {
          const y = ((((i * 127 - p.d) % (H + 120)) + H + 120) % (H + 120)) - 80
          ctx.beginPath()
          ctx.ellipse((i * 83) % W, y, 9 + (i % 3) * 5, 3, 0, 0, Math.PI * 2)
          ctx.fillStyle = i % 2 ? 'rgba(120,170,220,0.22)' : 'rgba(255,255,255,0.9)'
          ctx.fill()
        }
        for (const [d, word] of [[0, 0], [LENGTH, 1]]) {
          const y = this.yOf(p, d)
          if (y < -90 || y > H + 40) continue
          for (let x = 0, i = 0; x < W; x += 16, i++) for (const row of [0, 1]) box(ctx, x, y + row * 16, 16, 16, word ? ((i + row) % 2 ? C.ink : '#FFFFFF') : (i + row) % 2 ? PLAYER_COLOR[pl] : '#FFFFFF')
        }
        // The tracks left behind.
        for (const k of [-10, 10]) {
          ctx.beginPath()
          for (const q of p.trail) ctx.lineTo(q.x + k, this.yOf(p, q.d))
          ctx.lineTo(p.x + k, SKI_Y)
          ctx.lineWidth = 5
          ctx.lineCap = ctx.lineJoin = 'round'
          ctx.strokeStyle = 'rgba(110,160,215,0.5)'
          ctx.stroke()
        }
      })
      ctx.restore()
    }
    this.pool3.begin()
    for (const pl of PLAYERS) {
      const p = this.p[pl], turn = this.angle(pl)
      this.items.forEach((it, i) => {
        const y = this.yOf(p, it.d)
        if (y < -f.y - 30 || y > H - 8) return
        // Everything pops up as it comes into view, so nothing pokes into the other half.
        const k = clamp((H - 8 - y) / 46, 0.01, 1)
        const key = it.kind === 'gate' ? (p.done.has(i) ? 'done' : i % 2 ? 'red' : 'blue') : it.kind
        const m = this.pool3.put(key, this.sp(it.x, y, pl))
        m.scale.setScalar(k)
        m.rotation.y = turn
      })
      const m = this.skiers3[pl], down = t - p.fall < 0.9, spin = down ? (t - p.fall) * 12 : 0
      v.at(m, this.sp(p.x, SKI_Y, pl), down ? Math.abs(Math.sin((t - p.fall) * 7)) * 16 : 0)
      m.rotation.y = turn - clamp(p.vx / 420, -0.7, 0.7) + spin
      m.rotation.z = (pl ? -1 : 1) * -clamp(p.vx / 900, -0.3, 0.3)
      m.blob.look(0, pl ? 1 : -1)
    }
    v.draw(ctx)
    box(ctx, 0, this.midY - 3, this.w, 6, C.ink)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // How far both are.
      const x = W - 4, a = 30, b = H - 24
      seg(ctx, x, a, x, b, C.ink, 11)
      seg(ctx, x, a, x, b, '#FFFFFF', 6)
      for (const who of [other(pl), pl]) {
        const y = a + (b - a) * Math.min(1, this.p[who].d / LENGTH)
        circle(ctx, x, y, who === pl ? 10 : 8)
        ctx.fillStyle = PLAYER_COLOR[who]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    })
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

  touchUp(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== id) return
    p.id = null
    p.want = p.x
  }

  tick(dt) {
    if (!this.running) return
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (this.time - p.fall < 0.9) {
        p.v = p.vx = 0
        continue
      }
      const was = p.d
      p.vx += (clamp((p.want - p.x) * 6, -STEER, STEER) - p.vx) * Math.min(1, dt * 9)
      p.x = clamp(p.x + p.vx * dt, 24, this.W - 24)
      // Speed drifts back to normal; hard turns cost a little.
      const goal = BASE - Math.abs(p.vx) * 0.12
      p.v += (goal - p.v) * Math.min(1, dt * (p.v < goal ? 1.3 : 0.45))
      p.d += p.v * dt
      p.trail.push({ x: p.x, d: p.d })
      while (p.trail.length && p.d - p.trail[0].d > SKI_Y + this.field.y + 10) p.trail.shift()
      this.items.forEach((it, i) => {
        if (p.done.has(i) || it.soft) return
        if (it.kind === 'gate') {
          if (was < it.d && p.d >= it.d) {
            if (Math.abs(p.x - it.x) < GATE_W / 2 - 4) this.through(pl, i)
            else this.missed(pl)
          }
        } else if (Math.abs(it.d - p.d) < 16 && Math.abs(it.x - p.x) < (it.kind === 'tree' ? 24 : 28)) {
          p.done.add(i)
          this.crash(pl)
        }
      })
      if (p.d >= LENGTH) {
        this.running = false
        const q = this.sp(p.x, SKI_Y, pl)
        this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
        this.pop('Finish!', { players: [pl], size: 52, color: C.yellow, hold: 1 })
        return this.finish(pl)
      }
    }
  }

  through(pl, i) {
    const p = this.p[pl], q = this.sp(p.x, SKI_Y, pl)
    p.done.add(i)
    p.v = Math.min(TOP, p.v + 60)
    this.spark(q.x, q.y, 0.7, C.yellow)
    sfx('pop')
    buzz(8)
  }

  missed(pl) {
    const p = this.p[pl]
    p.v *= 0.6
    this.pop('Missed!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.75 }, size: 30, color: C.red, hold: 0.2 })
    sfx('splat')
  }

  crash(pl) {
    const p = this.p[pl], q = this.sp(p.x, SKI_Y, pl)
    p.fall = this.time
    this.puff(q.x, q.y, '#FFFFFF', 16, 8)
    this.pop('Ouch!', { players: [pl], size: 40, color: C.red, hold: 0.3 })
    sfx('big')
    buzz(40)
  }
}
