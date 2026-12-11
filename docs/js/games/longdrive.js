// Long Drive: a three-tap golf swing. Tap to start, tap again to set the power as the bar climbs, then tap as the
// needle comes back to the mark: late or early hooks or slices the ball. Off the fairway the ball stops short.
// Three drives each; the longest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const DRIVES = 3, CLIMB = 1.1, BACK = 0.9, MAX = 320, FAIRWAY = 0.28

/** Metres and sideways drift (share of the distance) for power 0..1 and an aim miss of `off` (-1..1, 0 is perfect). */
export function drive(power, off) {
  const side = off * 0.9, metres = MAX * power * (1 - Math.abs(off) * 0.25)
  return { metres: Math.abs(side) > FAIRWAY ? metres * 0.6 : metres, side }
}

export class LongDrive extends Scene {
  get hint() { return 'Tap to swing · tap to set the power · tap as the needle reaches the mark · three drives, longest total' }

  build() { this.p = PLAYERS.map(() => ({ shots: [], phase: 0, t0: 0, power: 0, ball: null })) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  /** The bar: 0..1 up over CLIMB seconds, then back down; the aim needle runs 1..-1 over BACK seconds. */
  bar(me) {
    const t = this.time - me.t0
    return me.phase === 1 ? 1 - Math.abs(1 - t / CLIMB) : me.phase === 2 ? 1 - (2 * t) / BACK : 0
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.shots.length >= DRIVES || me.ball) return
    if (me.phase === 0) return Object.assign(me, { phase: 1, t0: this.time })
    if (me.phase === 1) {
      sfx('tick')
      return Object.assign(me, { phase: 2, t0: this.time, power: Math.max(0.05, this.bar(me)) })
    }
    this.hit(pl, this.bar(me))
  }

  hit(pl, off) {
    const me = this.p[pl], shot = drive(me.power, Math.max(-1, Math.min(1, off)))
    me.phase = 0
    me.ball = { ...shot, t0: this.time }
    sfx('hit')
    buzz(10)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // Missed power: the bar fell back to nothing. Missed aim: the needle ran out.
      if (me.phase === 1 && this.time - me.t0 > 2 * CLIMB) Object.assign(me, { phase: 2, t0: this.time, power: 0.05 })
      if (me.phase === 2 && this.time - me.t0 > BACK) this.hit(pl, -1)
      if (me.ball && this.time - me.ball.t0 > 1.4) {
        me.shots.push(me.ball.metres)
        this.pop(`${Math.round(me.ball.metres)} m`, { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
        me.ball = null
      }
    }
    if (!this.over && this.p.every(me => me.shots.length >= DRIVES)) {
      const [a, b] = this.p.map(me => me.shots.reduce((s, m) => s + m, 0))
      this.finish(Math.round(a) === Math.round(b) ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), len = this.H - 130
      // The fairway up the middle of the half, with the tee at the near end.
      const f1 = this.sp(this.W / 2 - this.W * 0.22, 60, pl), f2 = this.sp(this.W / 2 + this.W * 0.22, 60 + len, pl)
      box(ctx, Math.min(f1.x, f2.x), Math.min(f1.y, f2.y), Math.abs(f2.x - f1.x), Math.abs(f2.y - f1.y), 'rgba(155,211,126,0.55)', { r: 20 })
      if (me.ball) {
        const k = Math.min(1, (this.time - me.ball.t0) / 1.2), d = (me.ball.metres / MAX) * len * k
        const p = this.sp(this.W / 2 + me.ball.side * d * 0.9, 70 + d, pl)
        disc(ctx, p.x, p.y, 7 + Math.sin(k * Math.PI) * 6, C.white, 2.5)
      }
      // Power bar and aim mark beside the tee.
      const b = this.sp(this.W - 40, 70, pl), h = 120, v = me.phase === 1 ? this.bar(me) : me.power
      box(ctx, b.x - 10, pl ? b.y : b.y - h, 20, h, 'rgba(36,33,59,0.4)', { r: 8 })
      box(ctx, b.x - 10, pl ? b.y : b.y - h * v, 20, h * v, '#FFC93D', { r: 8 })
      if (me.phase === 2) {
        const n = this.sp(this.W / 2 + this.bar(me) * 90, 40, pl), m = this.sp(this.W / 2, 40, pl)
        box(ctx, m.x - 3, m.y - 12, 6, 24, C.white, { r: 3 })
        disc(ctx, n.x, n.y, 9, '#E0364F', 2.5)
      }
      const t = this.sp(this.W / 2, 18, pl), total = me.shots.reduce((s, m) => s + m, 0)
      const prompt = me.shots.length >= DRIVES ? 'Done' : ['Tap to swing', 'Tap for power', 'Tap at the mark'][me.phase]
      label(ctx, `${prompt} · drive ${Math.min(DRIVES, me.shots.length + 1)} of ${DRIVES} · ${Math.round(total)} m`, t.x, t.y, 15, { angle: a })
    }
  }
}
