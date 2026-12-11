// Shot Put: a power bar sweeps up and down; tap to lock it. Then the angle needle swings; tap to lock that and the shot
// flies. Around 40 degrees goes furthest. Three throws each; the longest wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg, box } from '../draw.js'

export const THROWS = 3, POWER_T = 1.1, ANGLE_T = 1.3, MAXV = 14

/** The sweeping power bar and angle needle at time t: power 0..1, angle 10..80 degrees. */
export const powerAt = t => Math.abs(Math.sin((t / POWER_T) * Math.PI))
export const angleAt = t => 10 + 70 * Math.abs(Math.sin((t / ANGLE_T) * Math.PI))
/** Metres thrown: a release about two metres up, at speed v and `deg` degrees. */
export function metres(power, deg) {
  const v = 6 + power * (MAXV - 6), a = (deg * Math.PI) / 180, vx = v * Math.cos(a), vy = v * Math.sin(a)
  const t = (vy + Math.sqrt(vy * vy + 2 * 9.8 * 2)) / 9.8
  return +(vx * t).toFixed(2)
}

export class ShotPut extends Scene {
  get hint() { return 'Tap to lock the power, then tap to lock the angle · about 40 degrees flies furthest · best of three' }

  build() { this.p = PLAYERS.map(() => ({ phase: 'power', t0: 0, power: 0, deg: 0, throws: [], fly: null })) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.throws.length >= THROWS || me.fly) return
    if (me.phase === 'power') {
      me.power = powerAt(this.time - me.t0)
      Object.assign(me, { phase: 'angle', t0: this.time })
      return sfx('tick')
    }
    me.deg = angleAt(this.time - me.t0)
    me.fly = { m: metres(me.power, me.deg), t0: this.time }
    sfx('shoot')
    buzz(10)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.t0 === 0) me.t0 = this.time
      if (!me.fly || this.time - me.fly.t0 < 1.2) continue
      me.throws.push(me.fly.m)
      this.pop(`${me.fly.m.toFixed(2)} m`, { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.4 })
      sfx('thud')
      me.fly = null
      Object.assign(me, { phase: 'power', t0: this.time })
    }
    if (this.over || !this.p.every(m => m.throws.length >= THROWS && !m.fly)) return
    const [a, b] = this.p.map(m => Math.max(...m.throws))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const ground = 110, k = 14
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), x0 = 40, t = this.time - me.t0
      const g0 = this.sp(10, ground, pl), g1 = this.sp(this.W - 10, ground, pl)
      seg(ctx, g0.x, g0.y, g1.x, g1.y, '#6B8F3A', 5)
      for (const m of [10, 15, 20]) {
        const p = this.sp(x0 + m * k, ground - 10, pl)
        label(ctx, `${m}`, p.x, p.y, 12, { angle: a, alpha: 0.7 })
      }
      const me0 = this.sp(x0, ground + 18, pl)
      blob(ctx, me0.x, me0.y, 16, PLAYER_COLOR[pl], { angle: a })
      if (me.fly) {
        const f = Math.min(1, (this.time - me.fly.t0) / 1.2), d = me.fly.m * k
        const s = this.sp(x0 + d * f, ground + 30 + Math.sin(f * Math.PI) * d * Math.tan((me.deg * Math.PI) / 180) * 0.25, pl)
        disc(ctx, s.x, s.y, 8, '#4A4A5A', 2.5)
      } else if (me.throws.length < THROWS) {
        const m = this.sp(this.W / 2, 230, pl)
        if (me.phase === 'power') {
          box(ctx, m.x - 80, m.y - 9, 160, 18, 'rgba(36,33,59,0.4)', { r: 9 })
          box(ctx, m.x - 80, m.y - 9, 160 * powerAt(t), 18, '#FFC93D', { r: 9 })
        } else {
          const deg = angleAt(t), r = (deg * Math.PI) / 180, e = this.sp(this.W / 2 + Math.cos(r) * 70, 200 + Math.sin(r) * 70, pl), o = this.sp(this.W / 2, 200, pl)
          seg(ctx, o.x, o.y, e.x, e.y, '#E0364F', 5)
          const lb = this.sp(this.W / 2, 290, pl)
          label(ctx, `${Math.round(deg)}°`, lb.x, lb.y, 18, { angle: a })
        }
      }
      const best = me.throws.length ? Math.max(...me.throws).toFixed(2) : '–', them = this.p[1 - pl].throws
      const tx = this.sp(this.W / 2, 30, pl)
      label(ctx, `Throw ${Math.min(THROWS, me.throws.length + 1)} of ${THROWS} · best ${best} m · them ${them.length ? Math.max(...them).toFixed(2) : '–'}`, tx.x, tx.y, 15, { angle: a })
    }
  }
}
