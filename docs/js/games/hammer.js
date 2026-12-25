// Hammer Throw: circle your finger round your thrower faster and faster, then let go. The hammer flies off the way it
// was swinging; outside the lines is a foul. Three throws each, the longest one wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, label, seg } from '../draw.js'
import { View3D, ball, blob } from '../three-kit.js'

const THROWS = 3, MAN_Y = 92, CHAIN = 46, SECTOR = Math.PI / 4, FLY = 0.9, MAX = 90

/** Meters for a release at `speed` px/s: fast spins go far, with diminishing returns. */
export const meters = speed => Math.round(85 * (1 - Math.exp(-speed / 700)) * 10) / 10

export class HammerThrow extends Scene {
  get countdown() { return true }
  get hint() { return 'Circle your finger round and round · let go towards the field' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.px = (this.H - MAN_Y - 22) / MAX
    this.spins = PLAYERS.map(() => ({ id: null, a: 0, samples: [], speed: 0, flying: null, marks: [], left: THROWS, wait: 0 }))
  }

  /** Local point `m` meters out along local angle `a` (0 is straight towards the middle). */
  out(a, m, pl) { return this.sp(this.W / 2 + Math.sin(a) * m * this.px, MAN_Y + Math.cos(a) * m * this.px, pl) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) {
      // The landing sector mown in bands.
      const o = this.sp(this.W / 2, MAN_Y, pl), up = this.angle(pl) - Math.PI / 2
      for (const m of [80, 60, 40, 20]) {
        ctx.beginPath()
        ctx.moveTo(o.x, o.y)
        ctx.arc(o.x, o.y, m * this.px, up - SECTOR, up + SECTOR)
        ctx.closePath()
        ctx.fillStyle = (m / 20) % 2 ? '#8ED36B' : '#A9E07C'
        ctx.fill()
      }
      for (const a of [-SECTOR, SECTOR]) {
        const p = this.out(a, 0, pl), q = this.out(a, MAX, pl)
        seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.85)', 4)
      }
      for (let m = 20; m <= 80; m += 20) {
        const c = this.sp(this.W / 2, MAN_Y, pl)
        ctx.beginPath()
        ctx.arc(c.x, c.y, m * this.px, this.angle(pl) - Math.PI / 2 - SECTOR, this.angle(pl) - Math.PI / 2 + SECTOR)
        ctx.lineWidth = 2.5
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'
        ctx.stroke()
        const t = this.out(SECTOR + 0.08, m, pl)
        label(ctx, `${m}`, t.x, t.y, 13, { angle: this.angle(pl), alpha: 0.75 })
      }
      const c = this.sp(this.W / 2, MAN_Y, pl)
      circle(ctx, c.x, c.y, 30)
      ctx.fillStyle = '#D9D2C3'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.white
      ctx.stroke()
    }
  }

  build3D() {
    const v = new View3D(this)
    this.men3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 20, this.angle(pl))))
    this.balls3 = PLAYERS.map(() => v.add(ball('#5A5670', 9)))
    return v
  }

  /** Where the hammer is right now: swinging round, flying, or resting by the thrower. */
  hammer(pl) {
    const s = this.spins[pl], c = this.sp(this.W / 2, MAN_Y, pl)
    if (s.flying) {
      const f = s.flying, k = Math.min(1, (this.time - f.t0) / FLY), to = this.out(f.a, f.m, pl), from = this.out(f.a, CHAIN / this.px, pl)
      return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, h: Math.sin(k * Math.PI) * (30 + f.m * 1.2) }
    }
    const r = s.id === null ? CHAIN * 0.6 : CHAIN
    return { x: c.x + Math.cos(s.a) * r, y: c.y + Math.sin(s.a) * r, h: s.id === null ? 0 : 10 }
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D())
    for (const pl of PLAYERS) {
      const s = this.spins[pl], c = this.sp(this.W / 2, MAN_Y, pl), h = this.hammer(pl)
      v.at(this.men3[pl], c)
      this.men3[pl].rotation.y = s.id === null ? 0 : Math.atan2(Math.cos(s.a), Math.sin(s.a)) - this.angle(pl)
      v.at(this.balls3[pl], h, h.h + 2)
      this.balls3[pl].visible = s.left > 0 || s.flying
    }
    // The 3D view paints its floor over the field, so marks and chains go on top of it.
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const s = this.spins[pl], c = this.sp(this.W / 2, MAN_Y, pl), h = this.hammer(pl)
      for (const [i, mk] of s.marks.entries()) {
        const p = this.out(mk.a, mk.m, pl), best = mk.m === this.best3(pl)
        if (mk.foul) {
          label(ctx, '✕', p.x, p.y, 20, { fill: C.red, angle: this.angle(pl), alpha: 0.8 })
          continue
        }
        circle(ctx, p.x, p.y, best ? 9 : 6)
        ctx.fillStyle = best ? C.yellow : C.white
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.stroke()
        if (best || i === s.marks.length - 1) {
          const q = this.out(mk.a, mk.m + 5, pl)
          label(ctx, `${mk.m} m`, q.x, q.y, 16, { angle: this.angle(pl) })
        }
      }
      if (!s.flying) seg(ctx, c.x, c.y, h.x, h.y, '#5A5670', 3)
    }
    for (const pl of PLAYERS) {
      const s = this.spins[pl], p = this.sp(this.W / 2, 34, pl)
      label(ctx, s.left ? `Throw ${THROWS - s.left + 1} of ${THROWS}` : `Best ${this.best3(pl) || 0} m`, p.x, p.y, 17, { angle: this.angle(pl) })
      if (s.id !== null && s.speed > 120) {
        const q = this.sp(this.W / 2 + 64, MAN_Y, pl)
        label(ctx, `${Math.round(meters(s.speed))} m`, q.x, q.y, 18, { fill: C.yellow, angle: this.angle(pl), alpha: Math.min(1, s.speed / 600) })
      }
    }
  }

  best3(pl) { return Math.max(0, ...this.spins[pl].marks.filter(m => !m.foul).map(m => m.m)) }

  /** The finger's angle round the thrower, in screen space. */
  around(x, y, pl) {
    const c = this.sp(this.W / 2, MAN_Y, pl)
    return { a: Math.atan2(y - c.y, x - c.x), r: Math.hypot(x - c.x, y - c.y) }
  }

  touchDown(id, x, y, pl) {
    const s = this.spins[pl]
    if (s.id !== null || s.flying || !s.left || s.wait > 0) return
    s.id = id
    s.a = this.around(x, y, pl).a
    s.samples = [{ a: s.a, r: 40, t: this.time }]
    s.speed = 0
  }

  touchMove(id, x, y, pl) {
    const s = this.spins[pl]
    if (s.id !== id) return
    const { a, r } = this.around(x, y, pl)
    let d = a - s.a
    d = Math.atan2(Math.sin(d), Math.cos(d))
    s.a = a
    const last = s.samples[s.samples.length - 1]
    s.samples.push({ a: last.a + d, r: Math.min(90, Math.max(20, r)), t: this.time })
    s.samples = s.samples.filter(p => this.time - p.t <= 0.25)
  }

  /** Swing speed over the last quarter second (px/s along the circle) and its direction (+1 or -1). */
  swing(s) {
    const a = s.samples[0], b = s.samples[s.samples.length - 1]
    if (!a || b.t - a.t < 0.05) return { speed: 0, dir: 1 }
    const w = (b.a - a.a) / (b.t - a.t), r = s.samples.reduce((n, p) => n + p.r, 0) / s.samples.length
    return { speed: Math.abs(w) * r, dir: Math.sign(w) || 1 }
  }

  touchUp(id, x, y, pl) {
    const s = this.spins[pl]
    if (s.id !== id) return
    s.id = null
    const { speed, dir } = this.swing(s)
    if (speed < 150) return
    // The hammer leaves along the circle's tangent; in local space, 0 is straight at the middle.
    const sa = s.a + dir * Math.PI / 2, local = this.sv(Math.cos(sa), Math.sin(sa), pl)
    const off = Math.atan2(local.x, local.y), m = meters(speed), foul = Math.abs(off) > SECTOR
    s.flying = { a: off, m: foul ? Math.min(m, 30) : m, t0: this.time }
    s.left--
    sfx('shoot')
    buzz(12)
    this.after(FLY, () => {
      const f = s.flying
      s.flying = null
      s.wait = 0.5
      s.marks.push({ a: f.a, m: f.m, foul })
      const p = this.out(f.a, f.m, pl)
      this.puff(p.x, p.y, '#C9B89A', 9, 5)
      this.shake(3)
      sfx('hit')
      if (foul) this.pop('Foul!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.6 }, size: 36, color: C.red, hold: 0.3 })
      else if (f.m === this.best3(pl)) this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 12)
      this.check()
    })
  }

  tick(dt) {
    for (const s of this.spins) {
      s.wait -= dt
      if (s.id !== null) s.speed = this.swing(s).speed
    }
  }

  check() {
    if (this.spins.some(s => s.left || s.flying)) return
    const a = this.best3(0), b = this.best3(1)
    if (a === b) {
      this.pop('Dead heat!', { size: 40, hold: 1 })
      return this.finish(null)
    }
    const won = a > b ? 0 : 1
    this.pop(`${Math.max(a, b)} m wins!`, { players: [won], size: 36, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
