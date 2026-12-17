// Ski Jump: hold to crouch and pick up speed down the in-run, then let go right at the lip to take off. Tap again as
// you come down to land cleanly; miss it and you fall and lose distance. Three jumps each; longest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label, runner, seg } from '../draw.js'

export const JUMPS = 3, LIP = 0.45, SWEET = 50, FLIGHT = 1.6, LAND = 0.35

/** Metres for a take-off at speed v released d pixels from the lip, landed cleanly or not. */
export const metres = (v, d, clean) => Math.round((v / 6) * (0.55 + 0.45 * Math.max(0, 1 - Math.abs(d) / SWEET)) * (clean ? 1 : 0.8))

export class SkiJump extends Scene {
  get hint() { return 'Hold to crouch down the in-run · let go at the lip to jump · tap to land as you come down' }

  build() { this.j = PLAYERS.map(() => ({ jump: 0, total: 0, x: 20, v: 0, hold: null, air: null, last: null, wait: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    for (const pl of PLAYERS) {
      const a = this.sp(10, this.H - 40, pl), b = this.sp(this.W * LIP, this.H * 0.45, pl), c = this.sp(this.W * LIP + 30, this.H * 0.47, pl), d = this.sp(this.W - 10, 60, pl)
      seg(ctx, a.x, a.y, b.x, b.y, '#8AA7C9', 8)
      seg(ctx, c.x, c.y, d.x, d.y, '#FFFFFF', 10)
    }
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
    for (const pl of PLAYERS) {
      const me = this.j[pl], ang = this.angle(pl)
      let x = me.x, y = this.slope(me.x) + 14
      if (me.air) {
        const f = Math.min(1, (this.time - me.air.t0) / FLIGHT), reach = Math.min(this.W - 30, this.W * LIP + (this.W * 0.55 - 30) * Math.min(1, me.air.v / 420))
        x = this.W * LIP + (reach - this.W * LIP) * f
        y = this.H * 0.47 + 14 - (this.H * 0.47 - 60) * f + Math.sin(f * Math.PI) * 50
      }
      const p = this.sp(x, y, pl)
      runner(ctx, p.x, p.y, me.hold !== null ? 13 : 16, PLAYER_COLOR[pl], { angle: ang, mood: me.air?.clean === false ? 'wow' : 'happy' })
      if (me.air && this.time - me.air.t0 > FLIGHT - LAND && me.air.clean === null) {
        const t = this.sp(this.W / 2, 110, pl)
        label(ctx, 'Land!', t.x, t.y, 26, { angle: ang, fill: C.yellow })
      }
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `Jump ${Math.min(JUMPS, me.jump + 1)} of ${JUMPS} · ${me.total} m`, s.x, s.y, 16, { angle: ang, fill: C.white })
    }
  }
}
