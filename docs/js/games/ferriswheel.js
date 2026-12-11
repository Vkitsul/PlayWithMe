// Ferris Wheel: the wheel turns and its cars pass your platform one by one. Tap as an empty car is at the platform
// to put a rider in it; tap too early or late and the rider wobbles back to the queue for a moment. A car with a
// red flag is closed: don't board it. The wheel speeds up; the same wheel for both. Most riders in 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 40, CARS = 8, WINDOW = 0.16, WAIT = 0.7, R = 120, CY = 210

/** How far car k is from the platform (bottom of the wheel), in radians, -π..π. */
export const offset = (spin, k) => Math.atan2(Math.sin(spin + (k / CARS) * Math.PI * 2), Math.cos(spin + (k / CARS) * Math.PI * 2))

export class FerrisWheel extends Scene {
  get hint() { return 'Tap as an empty car reaches your platform · never board a red-flag car · most riders wins' }

  build() {
    this.spin = 0
    this.closed = new Set()
    this.p = PLAYERS.map(() => ({ seats: new Set(), riders: 0, wobble: -9, passed: new Set() }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  /** The car nearest the platform now. */
  near() {
    let best = 0
    for (let k = 1; k < CARS; k++) if (Math.abs(offset(this.spin, k)) < Math.abs(offset(this.spin, best))) best = k
    return best
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.wobble < WAIT) return
    const k = this.near(), ok = Math.abs(offset(this.spin, k)) < WINDOW && !me.seats.has(k) && !this.closed.has(k)
    if (!ok) {
      me.wobble = this.time
      if (this.closed.has(k) && Math.abs(offset(this.spin, k)) < WINDOW) me.riders = Math.max(0, me.riders - 1)
      sfx('splat')
      return buzz(25)
    }
    me.seats.add(k)
    me.riders++
    sfx('pop')
    buzz(8)
  }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0
    if (t >= TIME) {
      const [a, b] = this.p.map(m => m.riders)
      return this.finish(a === b ? null : a > b ? 0 : 1)
    }
    this.spin += (0.55 + t * 0.018) * dt
    // Once a car is well past the platform its rider gets off at the top and it may be closed for its next lap.
    for (let k = 0; k < CARS; k++) {
      const o = offset(this.spin, k)
      if (Math.abs(Math.abs(o) - Math.PI) < 0.05) {
        for (const m of this.p) m.seats.delete(k)
        if (!this.flip?.has(k)) {
          ;(this.flip ??= new Set()).add(k)
          if (Math.random() < 0.3) this.closed.add(k)
          else this.closed.delete(k)
        }
      } else if (Math.abs(o) < 1) this.flip?.delete(k)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.p[pl], c = this.sp(this.W / 2, CY, pl)
      disc(ctx, c.x, c.y, R, 'rgba(255,255,255,0.12)', 5)
      for (let k = 0; k < CARS; k++) {
        // Angle 0 is the platform: straight towards the player's edge.
        const t = offset(this.spin, k), p = this.sp(this.W / 2 + Math.sin(t) * R, CY - Math.cos(t) * R, pl)
        seg(ctx, c.x, c.y, p.x, p.y, C.ink, 3)
        const fill = this.closed.has(k) ? '#E0364F' : me.seats.has(k) ? PLAYER_COLOR[pl] : '#FFFDF7'
        box(ctx, p.x - 16, p.y - 12, 32, 24, fill, { stroke: C.ink, line: 3, r: 7 })
        if (me.seats.has(k)) disc(ctx, p.x, p.y - 2, 7, '#FFE0B8', 2)
      }
      disc(ctx, c.x, c.y, 12, '#FFC93D', 3)
      const plat = this.sp(this.W / 2, CY - R - 26, pl)
      box(ctx, plat.x - 34, plat.y - 6, 68, 12, '#8A5A2B', { stroke: C.ink, line: 3, r: 4 })
      const q = this.sp(this.W / 2 - 70, CY - R - 30, pl)
      blob(ctx, q.x, q.y, 14, PLAYER_COLOR[pl], { angle: a, mood: this.time - me.wobble < WAIT ? 'sad' : undefined })
      const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0)), l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Riders ${me.riders} · them ${this.p[1 - pl].riders} · ${Math.ceil(left)} s`, l.x, l.y, 15, { angle: a })
    }
  }
}
