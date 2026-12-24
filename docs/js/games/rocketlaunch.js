// Rocket Launch: hold to fire the engine, let go to cut it. The rocket keeps climbing after you let go and slows to a
// stop; it should stop right on the orbit line. Five launches, each to a new orbit; the smallest total miss wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, rocket, seg } from '../draw.js'

export const ROUNDS = 5, THRUST = 400, GRAVITY = 200, PAD = 40, LOW = 170, HIGH = 350

/** Where a rocket at y moving up at v will stop once the engine is off. */
// Everything is drawn this much higher, so that the score line stays free.
const RAISE = 20
export const apex = (y, v) => y + (v * v) / (2 * GRAVITY)

export class RocketLaunch extends Scene {
  get hint() { return 'Hold to fire, let go early · it coasts up and should stop on the line · five launches' }

  build() {
    this.round = 0
    this.orbit = this.newOrbit()
    this.p = PLAYERS.map(() => ({ y: PAD, v: 0, id: null, burned: false, done: false, miss: 0, last: null, smoke: [], best: null, slow: 0 }))
  }

  newOrbit() { return LOW + Math.random() * (HIGH - LOW) }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    // The day ends a little above the ground: blue haze, then hills.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const g = ctx.createLinearGradient(0, 0, 0, -this.H)
      g.addColorStop(0, '#8FD3FF')
      g.addColorStop(0.35, 'rgba(94,140,235,0.75)')
      g.addColorStop(0.8, 'rgba(60,60,150,0)')
      ctx.fillStyle = g
      ctx.fillRect(-this.w / 2, -this.H, this.w, this.H)
      for (const [y, h, c, s] of [[-44, 22, '#5CB07A', 90], [-30, 14, '#7CCB6E', 130]]) {
        ctx.beginPath()
        ctx.moveTo(-this.w / 2, 4)
        for (let x = -this.w / 2; x <= this.w / 2 + 10; x += 10) ctx.lineTo(x, y - Math.sin(x / s * 3 + h) * h)
        ctx.lineTo(this.w / 2 + 10, 4)
        ctx.fillStyle = c
        ctx.fill()
      }
    })
  }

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
      me.smoke = me.smoke.filter(s => this.time - s.at < 1.4)
      for (const s of me.smoke) (s.x += s.vx * dt), (s.y = Math.max(16, s.y + s.vy * dt)), (s.vx *= 1 - 1.5 * dt), (s.vy *= 1 - 2 * dt)
      // Down again under a parachute.
      if (me.done) me.y = Math.max(PAD, me.y - 60 * dt)
      if (me.id !== null) {
        const low = me.y < PAD + 50
        me.smoke.push({ x: this.W / 2 + (Math.random() - 0.5) * 8, y: me.y - 26, vx: (Math.random() - 0.5) * (low ? 260 : 50), vy: me.v * 0.2 - 60, at: this.time, r: 7 + Math.random() * 7 })
      }
      if (me.done || (!me.burned && me.id === null)) continue
      me.v += ((me.id !== null ? THRUST : 0) - GRAVITY) * dt
      me.y += me.v * dt
      if (me.v <= 0 && me.id === null) {
        me.done = true
        me.best = me.y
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
      for (const s of me.smoke) {
        const q = this.sp(s.x, s.y + RAISE, pl), k = (this.time - s.at) / 1.4
        ctx.globalAlpha = 0.85 * (1 - k)
        disc(ctx, q.x, q.y, s.r * (1 + k * 1.6), k < 0.12 ? '#FFD98A' : '#F4F1EA', 0, false)
      }
      ctx.globalAlpha = 1
      const l1 = this.sp(20, this.orbit + RAISE, pl), l2 = this.sp(this.W - 20, this.orbit + RAISE, pl)
      ctx.strokeStyle = C.yellow
      ctx.lineWidth = 4
      ctx.setLineDash([14, 10])
      ctx.beginPath()
      ctx.moveTo(l1.x, l1.y)
      ctx.lineTo(l2.x, l2.y)
      ctx.stroke()
      ctx.setLineDash([])
      // A satellite waits on the orbit, and the pad with its tower on the ground.
      this.facing(ctx, 52, this.orbit + RAISE, pl, () => {
        ctx.rotate(Math.sin(this.time) * 0.15)
        for (const e of [-1, 1]) { seg(ctx, e * 8, 0, e * 16, 0, C.ink, 5); box(ctx, e * 24 - 9, -8, 18, 16, '#6FC4FF', { stroke: C.ink, line: 3, r: 3 }); seg(ctx, e * 24, -7, e * 24, 7, C.ink, 2) }
        box(ctx, -9, -11, 18, 22, C.yellow, { stroke: C.ink, line: 3, r: 5 })
        disc(ctx, 0, 0, 4, C.red, 2, false)
      })
      this.facing(ctx, this.W / 2, PAD + RAISE - 26, pl, () => {
        for (const [w, col] of [[8, C.ink], [4, '#8A93B8']]) { seg(ctx, 40, 0, 40, -72, col, w); for (const y of [-18, -42, -66]) seg(ctx, 40, y, 24, y, col, w) }
        box(ctx, -50, -5, 100, 14, '#8A93B8', { stroke: C.ink, line: 3.5, r: 5 })
      })
      // Where it stopped, next to where it should have.
      if (me.done) {
        const b = this.sp(this.W / 2 + 66, me.best + RAISE, pl), o = this.sp(this.W / 2 + 66, this.orbit + RAISE, pl)
        seg(ctx, b.x, b.y, o.x, o.y, C.ink, 7)
        seg(ctx, b.x, b.y, o.x, o.y, me.last < 10 ? '#9BE37E' : '#FF8A95', 3)
        disc(ctx, b.x, b.y, 6, me.last < 10 ? '#9BE37E' : '#FF8A95', 2.5, false)
      }
      const p = this.sp(this.W / 2, Math.min(this.H, me.y + RAISE), pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      if (me.done && me.y > PAD + 4) {
        ctx.rotate(Math.sin(this.time * 2) * 0.12)
        for (const x of [-30, -10, 10, 30]) seg(ctx, 0, -26, x, -64, C.ink, 2)
        ctx.beginPath()
        ctx.arc(0, -62, 34, Math.PI, 0)
        for (const x of [34 / 3, -34 / 3, -34]) ctx.quadraticCurveTo(x + 34 / 3, -72, x, -62)
        ctx.closePath()
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      } else if (me.id !== null) ctx.translate((Math.random() - 0.5) * 2.5, 0)
      rocket(ctx, PLAYER_COLOR[pl], { flame: me.id !== null ? 24 + Math.random() * 14 : 0, mood: me.v > 120 ? 'wow' : 'happy' })
      ctx.restore()
      const t = this.sp(this.W / 2, 14, pl)
      label(ctx, `Launch ${Math.min(ROUNDS, this.round + 1)} of ${ROUNDS} · missed by ${me.miss} · them ${this.p[1 - pl].miss}`, t.x, t.y, 15, { angle: a })
    }
  }
}
