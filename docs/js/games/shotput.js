// Shot Put: a power bar sweeps up and down; tap to lock it. Then the angle needle swings; tap to lock that and the shot
// flies. Around 40 degrees goes furthest. Three throws each; the longest wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 100)
  }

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
      buzz(20)
      const p = this.sp(40 + me.fly.m * Math.min(14, (this.W - 60) / 23), 108, pl)
      this.puff(p.x, p.y, '#F6E2B0', 26, 12)
      me.fly = null
      Object.assign(me, { phase: 'power', t0: this.time })
    }
    if (this.over || !this.p.every(m => m.throws.length >= THROWS && !m.fly)) return
    const [a, b] = this.p.map(m => Math.max(...m.throws))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const floor = 110, k = Math.min(14, (this.W - 60) / 23)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], x0 = 40, t = this.time - me.t0, them = this.p[1 - pl].throws, aiming = !me.fly && me.throws.length < THROWS
      // Seen from the side: the sandy landing strip with its metre marks, and flags at the throws so far.
      box(ctx, -this.field.x - 6, -floor, this.w + 12, 46, '#E7C68C', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, 16, -floor + 3, 52, 14, '#CFCBD8', { r: 6 })
      for (let m = 5; m <= 20; m += 5) {
        seg(ctx, x0 + m * k, -floor + 4, x0 + m * k, -floor + 18, C.white, 3)
        label(ctx, `${m} m`, x0 + m * k, -floor + 30, 13)
      }
      // Every shot leaves its dent in the sand.
      for (const m of me.throws) {
        const x = x0 + m * k
        ctx.beginPath()
        ctx.ellipse(x, -floor + 7, 12, 5, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#B98F55'
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(x, -floor + 9, 11, 3.4, 0, 0, Math.PI)
        ctx.fillStyle = '#F6E2B0'
        ctx.fill()
      }
      const flag = (m, col) => {
        const x = x0 + m * k
        seg(ctx, x, -floor, x, -floor - 26, C.ink, 3)
        box(ctx, x, -floor - 27, 16, 11, col, { stroke: C.ink, line: 2, r: 2 })
      }
      for (const m of them) flag(m, PLAYER_COLOR[1 - pl])
      for (const m of me.throws) flag(m, PLAYER_COLOR[pl])
      const r = (angleAt(t) * Math.PI) / 180, hold = { x: x0 + 20, y: -floor - 46 }
      runner(ctx, x0, -floor - 24, 22, PLAYER_COLOR[pl], { angle: me.fly ? 0.25 : me.phase === 'power' && aiming ? -0.3 * powerAt(t) : 0 })
      if (me.fly) {
        const at = f => {
          const d = me.fly.m * k
          return [hold.x + (d - 20) * f, -floor - 46 * (1 - f) - Math.sin(f * Math.PI) * d * Math.tan((me.deg * Math.PI) / 180) * 0.25]
        }
        const f = Math.min(1, (this.time - me.fly.t0) / 1.2)
        for (let i = 1; i < f * 14; i++) {
          circle(ctx, ...at(i / 14), 3)
          ctx.fillStyle = 'rgba(255,255,255,0.8)'
          ctx.fill()
        }
        disc(ctx, ...at(f), 11, '#5A5A6E', 3)
      } else if (aiming) {
        disc(ctx, hold.x, hold.y, 11, '#5A5A6E', 3)
        const mx = this.W / 2
        if (me.phase === 'power') {
          const p = powerAt(t)
          box(ctx, mx - 90, -236, 180, 24, C.cream, { stroke: C.ink, line: 4, r: 12 })
          if (p > 0.06) box(ctx, mx - 86, -232, 172 * p, 16, p > 0.85 ? '#FF5A6B' : '#FFC93D', { r: 8 })
          label(ctx, 'Tap for power', mx, -254, 17)
        } else {
          for (const [w, col] of [[11, C.ink], [5, '#FF5A6B']]) seg(ctx, hold.x, hold.y, hold.x + Math.cos(r) * 74, hold.y - Math.sin(r) * 74, col, w)
          label(ctx, `Tap for the angle · ${Math.round(angleAt(t))}°`, mx + 20, -254, 17)
        }
      }
      const best = me.throws.length ? Math.max(...me.throws).toFixed(2) : '–'
      label(ctx, `Throw ${Math.min(THROWS, me.throws.length + 1)} of ${THROWS} · best ${best} m · them ${them.length ? Math.max(...them).toFixed(2) : '–'}`, this.W / 2, -30, 15)
    })
  }
}
