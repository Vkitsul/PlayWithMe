// Turbo Loop: toy cars on a figure-of-eight track. Hold to speed up, let go before the bends or you fly off.
// First to finish 5 laps.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { THREE, View3D, block, toon, outline } from '../three-kit.js'
import * as rules from '../rules/loop.js'

const LAPS = 5, LANE = 13, ROAD = 58, VMAX = 470, ACCEL = 330, BRAKE = 560, GRIP = 1100, OUT_TIME = 1.2
const BRIDGE = 36, RAMP = 0.5

export class TurboLoop extends Scene {
  get hint() { return 'Hold to speed up · let go before the bends' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.tr = rules.track(this.W * 0.5 - ROAD * 0.62, this.H - ROAD * 0.72)
    this.cars = PLAYERS.map(pl => ({ s: pl ? this.tr.length / 2 : 0, gone: 0, v: 0, off: pl ? -LANE : LANE, slip: 0, held: new Set(), out: null, lap: 0 }))
    this.running = false
  }

  begin() { this.running = true }

  /** Scene point, heading and height of a car's place on the track. */
  place(s, off) {
    const p = rules.at(this.tr, s, off)
    return { ...p, x: p.x + this.w / 2, y: p.y + this.midY, z: this.rise(p.t) }
  }

  /** The strand passing over the crossing rides on a bridge. */
  rise(t) {
    const k = Math.max(0, 1 - Math.abs(t - Math.PI / 2) / RAMP)
    return BRIDGE * k * k * (3 - 2 * k)
  }

  road(ctx, off, width, color, dash = null, test = () => true) {
    ctx.beginPath()
    let pen = false
    for (let i = 0; i <= this.tr.pts.length; i++) {
      const p = this.place((i / this.tr.pts.length) * this.tr.length, off)
      if (!test(p)) {
        pen = false
        continue
      }
      if (pen) ctx.lineTo(p.x, p.y)
      else ctx.moveTo(p.x, p.y)
      pen = true
    }
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.setLineDash(dash ?? [])
    ctx.stroke()
    ctx.setLineDash([])
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#7CC86A'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0, i = 0; y < this.h; y += 44, i++) if (i % 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.09)'
      ctx.fillRect(0, y, this.w, 44)
    }
    // Bushes outside the road.
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97) % 100) / 100 * this.w, y = ((i * 61) % 100) / 100 * this.h
      if (this.tr.pts.some(p => Math.hypot(p.x + this.w / 2 - x, p.y + this.midY - y) < ROAD * 0.72)) continue
      for (const [dx, dy, r, fill] of [[2, 4, 11, 'rgba(36,33,59,0.22)'], [0, 0, 11, '#4FA356'], [-3, -3, 5, '#79C77A']]) {
        ctx.beginPath()
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
    }
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'round'
    this.road(ctx, 0, ROAD + 8, C.ink)
    this.road(ctx, 0, ROAD, '#FFFDF7')
    this.road(ctx, 0, ROAD, C.red, [14, 14])
    this.road(ctx, 0, ROAD - 12, '#6B6F8C')
    this.road(ctx, 0, 3, 'rgba(255,255,255,0.75)', [16, 16])
    for (const pl of PLAYERS) this.road(ctx, this.cars[pl].off, 4, PLAYER_COLOR[pl] + '88')
    // Chequered start lines, one for each player.
    for (const pl of PLAYERS) {
      const p = this.place(this.cars[pl].s, 0)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? C.ink : C.white
        ctx.fillRect(14 + j * 7, -ROAD / 2 + 6 + i * ((ROAD - 12) / 6), 7, (ROAD - 12) / 6)
      }
      ctx.restore()
    }
  }

  car3(color) {
    const g = new THREE.Group(), tilt = new THREE.Group()
    for (const [x, z] of [[9, 9], [9, -9], [-9, 9], [-9, -9]]) {
      const wheel = block('#2B2D4F', 9, 9, 5)
      wheel.position.set(x, 0, z)
      tilt.add(wheel)
    }
    const body = block(color, 34, 9, 16), cabin = block('#FFFDF7', 14, 7, 12), nose = block(color, 8, 6, 11), wing = block('#2B2D4F', 5, 3, 22)
    body.position.y = 4
    cabin.position.set(-3, 13, 0)
    nose.position.set(19, 4, 0)
    wing.position.set(-17, 14, 0)
    tilt.add(body, cabin, nose, wing)
    g.add(tilt)
    g.tilt = tilt
    return g
  }

  /** The bridge: a strip of road following the track, raised. */
  bridge3(width, color, drop) {
    const pos = [], idx = []
    const span = this.tr.pts.filter(p => Math.abs(p.t - Math.PI / 2) <= RAMP)
    span.forEach((p, i) => {
      for (const k of [-1, 1]) pos.push(p.x - Math.sin(p.a) * k * width / 2, this.rise(p.t) - drop, p.y + Math.cos(p.a) * k * width / 2)
      if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1)
    })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return new THREE.Mesh(geo, color === C.ink ? new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }) : toon(color, { side: THREE.DoubleSide }))
  }

  build3D() {
    const v = new View3D(this)
    const deck = this.bridge3(ROAD - 12, '#7B80A3', 0)
    deck.castShadow = deck.receiveShadow = true
    v.add(this.bridge3(ROAD + 8, C.ink, 1.6), this.bridge3(ROAD, '#FFE08A', 0.8), deck, this.bridge3(3, '#FFFFFF', -0.8))
    PLAYERS.forEach(pl => v.add(this.bridge3At(this.cars[pl].off, PLAYER_COLOR[pl])))
    this.cars3 = PLAYERS.map(pl => v.add(this.car3(PLAYER_COLOR[pl])))
    return v
  }

  /** A lane's colored line across the bridge. */
  bridge3At(off, color) {
    const line = this.bridge3(4, color, -0.8), a = line.geometry.attributes.position
    const span = this.tr.pts.filter(p => Math.abs(p.t - Math.PI / 2) <= RAMP)
    span.forEach((p, i) => {
      for (const j of [0, 1]) a.setXYZ(2 * i + j, a.getX(2 * i + j) - Math.sin(p.a) * off, a.getY(2 * i + j), a.getZ(2 * i + j) + Math.cos(p.a) * off)
    })
    return line
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D())
    for (const pl of PLAYERS) {
      const c = this.cars[pl], m = this.cars3[pl]
      if (c.out) {
        const t = this.time - c.out.t0
        v.at(m, { x: c.out.x + c.out.vx * t, y: c.out.y + c.out.vy * t }, c.out.z + Math.sin(Math.min(1, t / 0.7) * Math.PI) * 46)
        m.rotation.y = -c.out.a + t * 11
        m.scale.setScalar(Math.max(0.01, 1 - Math.max(0, t - 0.7) * 2))
      } else {
        const p = this.place(c.s, c.off)
        v.at(m, p, p.z)
        m.rotation.y = -p.a - c.slip * 0.5 * Math.sign(p.k)
        m.tilt.rotation.x = c.slip * 0.22 * Math.sign(p.k)
        m.scale.setScalar(c.blink > this.time && Math.sin(this.time * 30) > 0.4 ? 0.01 : 1)
      }
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const c = this.cars[pl], p = this.sp(this.W / 2, this.H * 0.52, pl), q = this.sp(this.W / 2, this.H * 0.52 - 34, pl)
      label(ctx, `Lap ${Math.min(LAPS, c.lap + 1)}/${LAPS}`, p.x, p.y, 25, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
      const risk = c.out ? 0 : c.slip
      label(ctx, c.out ? 'Off the track!' : risk > 0.75 ? 'Slow down!' : `${Math.round(c.v * 0.5)} km/h`, q.x, q.y, 16, { angle: this.angle(pl), fill: risk > 0.75 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) { this.cars[pl].held.add(id) }
  touchUp(id, x, y, pl) { this.cars[pl].held.delete(id) }
  /** A finger already down when the race starts counts from its first movement. */
  touchMove(id, x, y, pl) { this.cars[pl].held.add(id) }

  tick(dt) {
    if (!this.running) return
    for (const pl of PLAYERS) {
      const c = this.cars[pl]
      if (c.out) {
        if (this.time - c.out.t0 < OUT_TIME) continue
        c.out = null
        c.v = 0
        c.slip = 0
        c.blink = this.time + 0.8
      }
      c.v = c.held.size ? Math.min(VMAX, c.v + ACCEL * dt) : Math.max(0, c.v - BRAKE * dt)
      const p = this.place(c.s, c.off), bend = p.k / (1 - c.off * p.k), pull = (c.v * c.v * Math.abs(bend)) / GRIP
      c.slip += (Math.min(1.4, pull) - c.slip) * Math.min(1, dt * 9)
      if (c.slip > 0.85 && Math.random() < 0.3) this.puff(p.x, p.y, '#E8E4DA', 5, 1)
      if (c.slip > 1.18) {
        this.crash(pl, p)
        continue
      }
      const ds = (c.v * dt) / (1 - c.off * p.k)
      c.s += ds
      c.gone += ds
      const lap = Math.floor(c.gone / this.tr.length)
      if (lap > c.lap) {
        c.lap = lap
        sfx('go')
        if (lap >= LAPS) {
          const f = this.place(c.s, 0)
          this.confetti(f.x, f.y, [PLAYER_COLOR[pl], C.yellow, C.white], 50)
          return this.finish(pl)
        }
        this.pop(lap === LAPS - 1 ? 'Last lap!' : `Lap ${lap + 1}`, { players: [pl], size: 36, color: C.yellow, hold: 0.4 })
      }
    }
  }

  crash(pl, p) {
    const c = this.cars[pl], out = Math.sign(p.k) || 1
    // Flies off on the outside of the bend.
    c.out = { t0: this.time, x: p.x, y: p.y, z: p.z, a: p.a, vx: Math.cos(p.a) * 120 + Math.sin(p.a) * 80 * out, vy: Math.sin(p.a) * 120 - Math.cos(p.a) * 80 * out }
    this.puff(p.x, p.y, '#FFE8B8', 20, 7)
    this.shake(8)
    buzz(40)
    this.pop('Crash!', { players: [pl], size: 40, color: C.orange, hold: 0.4 })
  }
}
