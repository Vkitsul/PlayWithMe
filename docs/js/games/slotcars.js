// Slot Cars: both cars share one twisty track. Hold anywhere on your side to speed up, let go to brake. Take a bend
// too fast and the car flies off the slot and has to start again from a standstill. First to five laps.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, infield, label } from '../draw.js'

const LAPS = 5, TOP = 640, ACC = 430, BRAKE = 950, GRIP = 1300, LANE = 11, STEPS = 40, OFF = 1.2
/** The track's corners as fractions of the field, run through a smooth closed curve. */
const SHAPE = [[0.14, 0.3], [0.14, 0.7], [0.3, 0.9], [0.62, 0.9], [0.86, 0.72], [0.86, 0.62], [0.66, 0.5], [0.86, 0.38], [0.86, 0.28], [0.7, 0.1], [0.38, 0.1]]

/** Points along a closed Catmull-Rom curve through `pts`, with distance, heading and the fastest safe speed. */
export function track(pts) {
  const out = [], n = pts.length
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => pts[(i + k + n) % n])
    for (let s = 0; s < STEPS; s++) {
      const t = s / STEPS, t2 = t * t, t3 = t2 * t
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) })
    }
  }
  let d = 0
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length]
    p.d = d
    p.a = Math.atan2(q.y - p.y, q.x - p.x)
    d += Math.hypot(q.x - p.x, q.y - p.y)
  })
  out.forEach((p, i) => {
    // Curvature from the turn over a few samples either side.
    const a = out[(i - 3 + out.length) % out.length], b = out[(i + 3) % out.length]
    let turn = b.a - a.a
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    const len = (b.d - a.d + d) % d || 1
    p.safe = Math.min(TOP + 1, Math.sqrt(GRIP / Math.max(1e-5, Math.abs(turn) / len)))
  })
  return { pts: out, length: d }
}

export class SlotCars extends Scene {
  get hint() { return 'Hold to speed up · let go before the bends' }

  build() {
    const f = this.field
    this.track = track(SHAPE.map(([u, v]) => [f.x + u * f.w, f.y + v * f.h]))
    const start = this.track.pts[Math.floor(STEPS / 2)].d
    this.cars = PLAYERS.map(pl => ({ pl, d: start, run: 0, v: 0, gas: false, off: null }))
  }

  /** Where distance d puts a car in lane pl: position and heading. */
  at(d, pl) {
    const { pts, length } = this.track, s = ((d % length) + length) % length
    let i = pts.findIndex((p, k) => k === pts.length - 1 || pts[k + 1].d > s)
    const p = pts[i], q = pts[(i + 1) % pts.length], seg = (q.d || length) - p.d, k = seg ? (s - p.d) / seg : 0
    const x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k, side = pl ? -LANE : LANE
    return { x: x - Math.sin(p.a) * side, y: y + Math.cos(p.a) * side, a: p.a, safe: p.safe, i }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    const pts = this.track.pts
    infield(ctx, pts, 38)
    const path = w => {
      ctx.beginPath()
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.closePath()
      ctx.lineWidth = w
      ctx.stroke()
    }
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    path(64)
    // Red and white curbs where the bends are tight.
    pts.forEach((p, i) => {
      if (p.safe > TOP * 0.75) return
      const q = pts[(i + 1) % pts.length]
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
      ctx.strokeStyle = Math.floor(i / 2) % 2 ? '#FF5A6B' : C.white
      ctx.lineWidth = 64
      ctx.stroke()
    })
    ctx.strokeStyle = '#5A5670'
    path(52)
    ctx.strokeStyle = '#6E6A86'
    path(46)
    ctx.setLineDash([10, 8])
    for (const side of [LANE, -LANE]) {
      ctx.beginPath()
      pts.forEach((p, i) => {
        const x = p.x - Math.sin(p.a) * side, y = p.y + Math.cos(p.a) * side
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      })
      ctx.closePath()
      ctx.strokeStyle = 'rgba(20,18,36,0.7)'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    ctx.setLineDash([])
    const s = this.at(this.cars[0].d, 0), e = this.at(this.cars[0].d, 1)
    ctx.beginPath()
    ctx.moveTo(s.x - Math.sin(s.a) * 14, s.y + Math.cos(s.a) * 14)
    ctx.lineTo(e.x + Math.sin(e.a) * 14, e.y - Math.cos(e.a) * 14)
    ctx.strokeStyle = C.white
    ctx.lineWidth = 6
    ctx.stroke()
  }

  touchDown(id, x, y, pl) { this.cars[pl].gas = id }
  touchUp(id, x, y, pl) { if (this.cars[pl].gas === id) this.cars[pl].gas = false }

  tick(dt) {
    for (const car of this.cars) {
      if (car.off) {
        const o = car.off
        o.x += o.vx * dt
        o.y += o.vy * dt
        o.spin += dt * 9
        if (this.time - o.t0 > OFF) car.off = null
        continue
      }
      car.v = car.gas !== false ? Math.min(TOP, car.v + ACC * dt) : Math.max(0, car.v - BRAKE * dt)
      car.d += car.v * dt
      car.run += car.v * dt
      const p = this.at(car.d, car.pl)
      if (car.v > p.safe) {
        // Off the slot: it skids away along the tangent.
        car.off = { x: p.x, y: p.y, vx: Math.cos(p.a) * car.v * 0.5, vy: Math.sin(p.a) * car.v * 0.5, spin: 0, a: p.a, t0: this.time }
        car.v = 0
        this.shake(3)
        sfx('splat')
        buzz(25)
        this.pop('Off the track!', { players: [car.pl], size: 28, color: '#FF5A6B', at: { x: this.W / 2, y: 60 }, hold: 0.3 })
        continue
      }
      const lap = Math.floor(car.run / this.track.length)
      if (lap > (car.lap ?? 0)) {
        car.lap = lap
        sfx(lap >= LAPS ? 'cheer' : 'pop')
        if (lap >= LAPS) return this.finish(car.pl)
        this.pop(lap === LAPS - 1 ? 'Last lap!' : `Lap ${lap + 1}`, { players: [car.pl], size: 30, color: C.yellow, at: { x: this.W / 2, y: 60 }, hold: 0.3 })
      }
    }
  }

  draw(ctx) {
    const t = this.time
    for (const car of this.cars) {
      const p = car.off ? { x: car.off.x, y: car.off.y, a: car.off.a + car.off.spin } : this.at(car.d, car.pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      box(ctx, -17, -9 + 3, 34, 18, 'rgba(36,33,59,0.35)', { r: 7 })
      box(ctx, -17, -9, 34, 18, PLAYER_COLOR[car.pl], { stroke: C.ink, line: 3, r: 7 })
      box(ctx, 8, -7, 7, 14, C.yellow, { r: 3 })
      ctx.restore()
      blob(ctx, p.x - Math.cos(p.a) * 3, p.y - Math.sin(p.a) * 3, 8, PLAYER_COLOR[car.pl], { blink: t % 3 > 2.9, mood: car.off ? 'sad' : 'happy' })
    }
    for (const pl of PLAYERS) {
      const car = this.cars[pl], q = this.sp(this.W / 2, 22, pl)
      label(ctx, `Lap ${Math.min(LAPS, (car.lap ?? 0) + 1)}/${LAPS}  ·  ${car.gas !== false ? 'GO!' : 'hold to go'}`, q.x, q.y, 18, { angle: this.angle(pl), fill: car.gas !== false ? C.yellow : C.white })
    }
  }
}
