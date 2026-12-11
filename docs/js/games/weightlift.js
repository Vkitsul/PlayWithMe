// Weightlift: tap fast to heave the bar up before it sinks back, then hold it overhead: the bar tips one way or the
// other, so tap the side that is rising to steady it. Hold for three seconds and the next, heavier bar comes.
// Drop it and you start that lift again. Three lifts; first to finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const LIFTS = 3, HEAVE = 0.1, HOLD = 3, DROP = 0.6, PUSH = 0.25

/** How fast lift k's bar sinks back while heaving, in bar heights per second. */
export const sink = k => 0.25 + 0.1 * k
/** The tilt drift per second for lift k: heavier bars wander faster. */
export const wobble = k => 0.3 + 0.1 * k

export class Weightlift extends Scene {
  get hint() { return 'Tap fast to lift the bar · overhead, tap the side that rises to keep it level · hold three seconds · three lifts' }

  build() { this.p = PLAYERS.map(() => ({ k: 0, up: 0, held: -1, tilt: 0, spin: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.k >= LIFTS) return
    if (me.held < 0) {
      me.up = Math.min(1, me.up + HEAVE)
      sfx('tick')
      if (me.up >= 1) Object.assign(me, { held: this.time, tilt: 0, spin: (Math.random() < 0.5 ? -1 : 1) * wobble(me.k) })
      return
    }
    // Tap the left or right of your half to push that end down.
    me.spin -= (this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) * PUSH
    buzz(4)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.k >= LIFTS || this.over) continue
      if (me.held < 0) {
        me.up = Math.max(0, me.up - sink(me.k) * dt)
        continue
      }
      // The bar runs away the way it leans, faster the further it leans.
      me.spin += Math.sign(me.tilt || me.spin) * wobble(me.k) * dt
      me.tilt += me.spin * dt
      if (Math.abs(me.tilt) > DROP) {
        Object.assign(me, { held: -1, up: 0, tilt: 0, spin: 0 })
        sfx('thud')
        buzz(40)
        const p = this.sp(this.W / 2, 120, pl)
        this.puff(p.x, p.y, '#C9CED6', 14, 8)
        continue
      }
      if (this.time - me.held < HOLD) continue
      me.k++
      Object.assign(me, { held: -1, up: 0, tilt: 0, spin: 0 })
      sfx(me.k >= LIFTS ? 'cheer' : 'pop')
      if (me.k >= LIFTS) this.finish(pl)
      else this.pop('Good lift!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = Math.min(me.k, LIFTS - 1), body = this.sp(this.W / 2, 110, pl)
      blob(ctx, body.x, body.y, 30, PLAYER_COLOR[pl], { angle: a, mood: me.held >= 0 ? 'wow' : 'happy' })
      const ly = 150 + me.up * 90, half = 120, c = Math.cos(me.tilt), s = Math.sin(me.tilt)
      const l = this.sp(this.W / 2 - half * c, ly - half * s, pl), r = this.sp(this.W / 2 + half * c, ly + half * s, pl)
      seg(ctx, l.x, l.y, r.x, r.y, '#5C6370', 8)
      for (const e of [l, r]) for (let j = 0; j <= k; j++) disc(ctx, e.x + (e === l ? 1 : -1) * j * 9 * (pl ? -1 : 1), e.y, 18 - j * 2, '#3B3950', 3)
      const t = this.sp(this.W / 2, 34, pl), held = me.held >= 0
      const left = held ? Math.max(0, HOLD - (this.time - me.held)).toFixed(1) + ' s' : `${Math.round(me.up * 100)}%`
      label(ctx, me.k >= LIFTS ? 'Done!' : `Lift ${me.k + 1} of ${LIFTS} · ${held ? 'hold it ' : 'lift it '}${left}`, t.x, t.y, 17, { angle: a })
      if (held) {
        const g = this.sp(this.W / 2, 330, pl)
        box(ctx, g.x - 60, g.y - 6, 120, 12, 'rgba(36,33,59,0.35)', { r: 6 })
        disc(ctx, g.x + (me.tilt / DROP) * 60 * (pl ? -1 : 1), g.y, 9, Math.abs(me.tilt) > DROP * 0.7 ? '#E0364F' : '#9BD37E', 2.5)
      }
    }
  }
}
