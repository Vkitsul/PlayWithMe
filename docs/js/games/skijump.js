// Ski Jump: hold to crouch and pick up speed down the in-run, then let go right at the lip to take off. Tap again as
// you come down to land cleanly; miss it and you fall and lose distance. Three jumps each; longest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, fir, label, runner, seg } from '../draw.js'

export const JUMPS = 3, LIP = 0.45, SWEET = 50, FLIGHT = 1.6, LAND = 0.35

/** Metres for a take-off at speed v released d pixels from the lip, landed cleanly or not. */
export const metres = (v, d, clean) => Math.round((v / 6) * (0.55 + 0.45 * Math.max(0, 1 - Math.abs(d) / SWEET)) * (clean ? 1 : 0.8))

export class SkiJump extends Scene {
  get hint() { return 'Hold to crouch down the in-run · let go at the lip to jump · tap to land as you come down' }

  build() { this.j = PLAYERS.map(() => ({ jump: 0, total: 0, x: 20, v: 0, hold: null, air: null, last: null, wait: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    const lip = this.W * LIP, top = this.slope(lip)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      // Far peaks with snow on their tips, and firs along the run-out.
      for (const [u, v, w] of [[0.98, 0.62, 120], [0.72, 0.5, 105], [0.5, 0.72, 110]]) for (const [part, col] of [[1, '#BFD8EE'], [0.32, '#FFFFFF']]) {
        const x = this.W * u, y = this.H * v, h = (y - 50) * part
        ctx.beginPath()
        for (const [a, b] of [[-1, 1], [0, 0], [1, 1], [0.45, 0.82], [0.1, 1], [-0.4, 0.8]]) ctx.lineTo(x + a * w * part, -y + b * h)
        ctx.closePath()
        ctx.fillStyle = col
        ctx.fill()
      }
      for (const [u, r] of [[0.66, 13], [0.73, 10], [0.83, 14], [0.97, 12]]) fir(ctx, this.W * u, -58, r)
      // The ramp on its trestle, dropping away behind the lip to a long run-out.
      ctx.beginPath()
      for (const [x, y] of [[8, 42], [8, this.slope(8)], [lip, top], [lip + 4, top - 14]]) ctx.lineTo(x, -y)
      ctx.quadraticCurveTo(lip + 14, -50, lip + 62, -50)
      ctx.lineTo(this.W - 8, -50)
      ctx.lineTo(this.W - 8, -42)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#A9CDEE'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      // Beams inside the ramp, then a thick cap of snow.
      for (let x = 18; x < lip - 20; x += 36) seg(ctx, x, -50, Math.min(lip - 4, x + 60), -Math.min(this.slope(x + 60), this.slope(x)) + 10, 'rgba(255,255,255,0.45)', 5)
      seg(ctx, 17, -this.slope(17) + 11, lip - 7, -top + 9, '#FFFFFF', 13)
      seg(ctx, 17, -this.slope(17) + 8, lip - 6, -top + 7, '#C9E2F7', 4)
      // Let go on the green.
      seg(ctx, lip - 34, -this.slope(lip - 34) + 4, lip - 2, -top + 4, '#6CCB5F', 8)
      for (const [k, x] of [0.62, 0.76, 0.9].entries()) {
        seg(ctx, this.W * x, -50, this.W * x, -78, C.ink, 4)
        box(ctx, this.W * x, -80, 18, 12, ['#FFC93D', '#FF8F3A', '#FF5A6B'][k], { stroke: C.ink, line: 2.5, r: 3 })
      }
    })
  }

  /** Height of the in-run at x, in the player's own coordinates. */
  slope(x) { return this.H - 40 - ((this.H * 0.55 - 40) * (x - 10)) / (this.W * LIP - 10) }

  touchDown(id, x, y, pl) {
    const me = this.j[pl]
    if (!this.live || this.over || me.jump >= JUMPS || this.time < me.wait) return
    if (me.air) {
      if (this.time - me.air.t0 > FLIGHT - LAND && me.air.clean === null) me.air.clean = true
      else if (me.air.clean === null) me.air.clean = false
      return
    }
    me.hold = id
  }

  touchUp(id) {
    for (const me of this.j) if (me.hold === id) {
      me.hold = null
      if (!me.air && me.x > 30) this.takeOff(me)
    }
  }

  takeOff(me) {
    me.air = { t0: this.time, d: me.x - this.W * LIP, v: me.v, clean: null }
    sfx('shoot')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.j[pl]
      if (me.jump >= JUMPS || this.time < me.wait) continue
      if (!me.air) {
        if (me.hold === null && me.x <= 20) continue
        me.v += (me.hold !== null ? 160 : 70) * dt
        me.x += me.v * dt
        if (me.x > this.W * LIP + SWEET) this.takeOff(me)
        continue
      }
      if (this.time - me.air.t0 < FLIGHT) continue
      const m = metres(me.air.v, me.air.d, me.air.clean === true)
      me.total += m
      me.last = m
      me.jump++
      sfx(me.air.clean ? 'cheer' : 'splat')
      buzz(me.air.clean ? 10 : 30)
      this.pop(`${m} m${me.air.clean ? '' : ' · fell'}`, { players: [pl], size: 26, color: me.air.clean ? C.yellow : '#FFB3BB', hold: 0.4, at: { x: this.W / 2, y: 140 } })
      Object.assign(me, { x: 20, v: 0, air: null, hold: null, wait: this.time + 1 })
    }
    if (this.over || this.j.some(me => me.jump < JUMPS)) return
    const [a, b] = this.j.map(me => me.total)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const lip = this.W * LIP, tilt = Math.atan2(this.H * 0.55 - 40, lip - 10)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.j[pl], them = this.j[1 - pl], f = me.air ? Math.min(1, (this.time - me.air.t0) / FLIGHT) : 0
      let x = me.x, y = this.slope(me.x) + 16
      if (me.air) {
        const reach = Math.min(this.W - 30, lip + (this.W * 0.55 - 30) * Math.min(1, me.air.v / 420))
        x = lip + (reach - lip) * f
        y = this.H * 0.47 + 14 - (this.H * 0.47 - 60) * f + Math.sin(f * Math.PI) * 50
        ctx.beginPath()
        ctx.ellipse(x, -56, 8 + 12 * f, 4, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.2)'
        ctx.fill()
      }
      const fell = me.air?.clean === false, crouch = me.hold !== null && !me.air
      if (me.v > 60 && !me.air) for (let i = 1; i < 4; i++) seg(ctx, x - i * 13, -y - i * 8, x - i * 13 - 9, -y - i * 8 - 6, 'rgba(255,255,255,0.9)', 3)
      ctx.save()
      ctx.translate(x, -y)
      ctx.rotate(me.air ? -0.35 + f * 0.6 + (fell ? Math.sin(this.time * 22) * 0.5 : 0) : tilt)
      for (const [w, col] of [[9, C.ink], [4, '#FF8F3A']]) for (const d of [13, 19]) seg(ctx, -24, d, 30, d - (me.air ? 5 : 0), col, w)
      runner(ctx, me.air ? 5 : 0, crouch ? 4 : 0, crouch ? 14 : 18, PLAYER_COLOR[pl], { stride: me.air ? 1.5 : 0, mood: fell ? 'wow' : 'happy' })
      ctx.restore()
      if (me.hold !== null && !me.air && Math.abs(x - lip) < SWEET * 0.7) label(ctx, 'Let go!', this.W * 0.72, -this.H * 0.62, 26, { fill: C.yellow })
      if (me.air && this.time - me.air.t0 > FLIGHT - LAND && me.air.clean === null) label(ctx, 'Tap to land!', this.W * 0.68, -this.H * 0.62, 26, { fill: C.yellow })
      label(ctx, `Jump ${Math.min(JUMPS, me.jump + 1)} of ${JUMPS} · ${me.total} m · them ${them.total} m`, this.W / 2, -22, 15)
    })
  }
}
