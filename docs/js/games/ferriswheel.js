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
    this.p = PLAYERS.map(() => ({ seats: new Set(), riders: 0, wobble: -9, off: [] }))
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
    Object.assign(me, { hop: this.time, car: k })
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
        for (const m of this.p) if (m.seats.delete(k)) m.off = [...m.off.slice(-4), this.time]
        if (!this.flip?.has(k)) {
          ;(this.flip ??= new Set()).add(k)
          if (Math.random() < 0.3) this.closed.add(k)
          else this.closed.delete(k)
        }
      } else if (Math.abs(o) < 1) this.flip?.delete(k)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), me = this.p[pl], wobble = this.time - me.wobble < WAIT
      this.facing(ctx, this.W / 2, CY, pl, () => {
        // The stand, then the rims with their lamps, then the cars, which always hang upright.
        for (const [w, col] of [[15, C.ink], [8, '#D9574E']]) for (const e of [-1, 1]) seg(ctx, 0, 0, e * 78, R + 44, col, w)
        ctx.beginPath()
        ctx.arc(0, 0, R, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.08)'
        ctx.fill()
        for (const [r, w, col] of [[R, 11, C.ink], [R, 5, '#FFD24A'], [R * 0.56, 8, C.ink], [R * 0.56, 3, '#8FD3F5']]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        const spoke = k => { const t = offset(this.spin, k); return [Math.sin(t) * R, Math.cos(t) * R] }
        for (const [w, col] of [[7, C.ink], [2.5, C.white]]) for (let k = 0; k < CARS; k++) seg(ctx, 0, 0, ...spoke(k), col, w)
        for (let k = 0; k < 24; k++) { const t = this.spin + (k / 24) * Math.PI * 2, on = (k + Math.floor(this.time * 5)) % 3 === 0; disc(ctx, Math.sin(t) * R, Math.cos(t) * R, on ? 4 : 3, on ? '#FFFBD6' : '#F2913A', 0, false) }
        disc(ctx, 0, 0, 20, '#D9574E', 4)
        label(ctx, '★', 0, 0, 22, { fill: C.yellow, angle: this.spin })
        // The platform, the stairs up to it, and whoever is next in the queue.
        box(ctx, -46, R + 32, 92, 14, '#B9794A', { stroke: C.ink, line: 3.5, r: 4 })
        for (const x of [-30, -10, 10, 30]) seg(ctx, x, R + 36, x, R + 43, 'rgba(60,30,14,0.45)', 2)
        const since = this.time - (me.hop ?? -9)
        if (since > 0.25) blob(ctx, -66 + Math.min(1, (since - 0.25) * 3) * 6, R + 28 - Math.abs(Math.sin(this.time * 5)) * 3, 14, PLAYER_COLOR[pl], { mood: wobble ? 'sad' : 'happy', look: { x: 60, y: -40 } })
        for (let k = 0; k < CARS; k++) {
          const [x, y] = spoke(k), shut = this.closed.has(k), t = this.time * 3 + k
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(Math.sin(t) * 0.07 + (wobble && k === this.near() ? Math.sin(this.time * 40) * 0.2 : 0))
          const hop = me.seats.has(k) && me.car === k ? Math.min(1, since / 0.25) : 1
          for (const e of [-1, 1]) seg(ctx, 0, -3, e * 15, 10, C.ink, 3)
          if (me.seats.has(k)) blob(ctx, -62 * (1 - hop), 8 + 18 * (1 - hop) - Math.sin(hop * Math.PI) * 24, 10, PLAYER_COLOR[pl], { mood: 'happy' })
          ctx.beginPath()
          ctx.moveTo(-18, 10)
          ctx.lineTo(18, 10)
          ctx.quadraticCurveTo(17, 27, 0, 27)
          ctx.quadraticCurveTo(-17, 27, -18, 10)
          ctx.closePath()
          ctx.lineJoin = 'round'
          ctx.fillStyle = shut ? '#8C8798' : ['#FFFDF7', '#FFE08A', '#BFE6FF', '#FFC9DA'][k % 4]
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          if (shut) for (const e of [-1, 1]) seg(ctx, -7, 18 - 6 * e, 7, 18 + 6 * e, '#FF5A6B', 4)
          disc(ctx, 0, -2, 4.5, '#FFD24A', 2.5, false)
          ctx.restore()
        }
        // Up at the top the ride is over: they step off and float away under a balloon.
        for (const o of me.off) {
          const u = (this.time - o) / 1.6
          if (u > 1) continue
          const x = 14 + u * 120, y = -R + 6 - Math.sin(u * 3) * 14
          ctx.globalAlpha = Math.min(1, (1 - u) * 3)
          seg(ctx, x, y, x + 3, y - 24, C.ink, 2)
          disc(ctx, x + 3, y - 32, 10, '#FF7A9C', 3)
          blob(ctx, x, y, 9, PLAYER_COLOR[pl], { mood: 'wow' })
          ctx.globalAlpha = 1
        }
      })
      const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0)), l = this.sp(this.W / 2, 22, pl)
      label(ctx, `Riders ${me.riders} · them ${this.p[1 - pl].riders} · ${Math.ceil(left)} s`, l.x, l.y, 15, { angle: a })
    }
  }
}
