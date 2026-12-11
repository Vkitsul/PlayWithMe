// Rocket Launch: hold to fire the engine, let go to cut it. The rocket keeps climbing after you let go and slows to a
// stop; it should stop right on the orbit line. Five launches, each to a new orbit; the smallest total miss wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'

export const ROUNDS = 5, THRUST = 400, GRAVITY = 200, PAD = 40, LOW = 170, HIGH = 350

/** Where a rocket at y moving up at v will stop once the engine is off. */
export const apex = (y, v) => y + (v * v) / (2 * GRAVITY)

export class RocketLaunch extends Scene {
  get hint() { return 'Hold to fire, let go early · it coasts up and should stop on the line · five launches' }

  build() {
    this.round = 0
    this.orbit = this.newOrbit()
    this.p = PLAYERS.map(() => ({ y: PAD, v: 0, id: null, burned: false, done: false, miss: 0, last: null }))
  }

  newOrbit() { return LOW + Math.random() * (HIGH - LOW) }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.burned || me.done) return
    me.id = id
    sfx('roll')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    me.burned = true
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.done || (!me.burned && me.id === null)) continue
      me.v += ((me.id !== null ? THRUST : 0) - GRAVITY) * dt
      me.y += me.v * dt
      if (me.v <= 0 && me.id === null) {
        me.done = true
        me.last = Math.round(Math.abs(me.y - this.orbit))
        me.miss += me.last
        sfx(me.last < 10 ? 'cheer' : 'thud')
        if (me.last < 10) buzz(15)
        this.pop(me.last < 3 ? 'Perfect!' : `Off by ${me.last}`, { players: [pl], size: 28, color: me.last < 10 ? PLAYER_COLOR[pl] : '#FFB3BB', hold: 0.4 })
      }
    }
    if (this.p.every(p => p.done) && !this.wait) {
      this.wait = true
      this.after(1.6, () => {
        this.wait = false
        this.round++
        if (this.round >= ROUNDS) {
          const [a, b] = this.p.map(p => p.miss)
          return this.finish(a === b ? null : a < b ? 0 : 1)
        }
        this.orbit = this.newOrbit()
        for (const me of this.p) Object.assign(me, { y: PAD, v: 0, id: null, burned: false, done: false })
      })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const l1 = this.sp(20, this.orbit, pl), l2 = this.sp(this.W - 20, this.orbit, pl)
      ctx.strokeStyle = C.yellow
      ctx.lineWidth = 4
      ctx.setLineDash([14, 10])
      ctx.beginPath()
      ctx.moveTo(l1.x, l1.y)
      ctx.lineTo(l2.x, l2.y)
      ctx.stroke()
      ctx.setLineDash([])
      const p = this.sp(this.W / 2, Math.min(this.H, me.y), pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      if (me.id !== null) {
        ctx.fillStyle = C.orange
        ctx.beginPath()
        ctx.moveTo(-10, 26)
        ctx.lineTo(0, 46 + Math.random() * 14)
        ctx.lineTo(10, 26)
        ctx.fill()
      }
      ctx.beginPath()
      ctx.moveTo(0, -34)
      ctx.quadraticCurveTo(16, -16, 14, 26)
      ctx.lineTo(-14, 26)
      ctx.quadraticCurveTo(-16, -16, 0, -34)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, -6, 7, 0, Math.PI * 2)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.stroke()
      ctx.restore()
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Launch ${Math.min(ROUNDS, this.round + 1)} of ${ROUNDS} · missed by ${me.miss} · them ${this.p[1 - pl].miss}`, t.x, t.y, 15, { angle: a })
    }
  }
}
