// Relay: four runners each, 100 metres a leg. Tap fast to run. In the last 20 metres of a leg, swipe to pass the
// baton: the later in the zone, the faster the next runner starts, but miss the zone and the baton drops. First team
// home wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const LEGS = 4, LEG = 100, ZONE = 20, KICK = 0.5, DECAY = 0.45, MAXV = 11, DROP = 1.5, SWIPE = 50

/** Starting speed of the next runner for a pass at speed v, `into` metres into the zone. */
export const handoff = (v, into) => v * (0.3 + 0.7 * Math.min(1, into / ZONE))

export class Relay extends Scene {
  get hint() { return 'Tap fast to run · in the last 20 m of each leg, swipe to pass the baton · late passes are faster, too late drops it' }

  build() { this.p = PLAYERS.map(() => ({ leg: 0, d: 0, v: 0, wait: 0, swipe: null, done: false })) }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.done || this.time < me.wait) return
    me.v = Math.min(MAXV, me.v + KICK)
    me.swipe = { id, ...this.lp(x, y, pl) }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (s?.id !== id) return
    me.swipe = null
    const l = this.lp(x, y, pl)
    if (Math.hypot(l.x - s.x, l.y - s.y) < SWIPE || me.leg >= LEGS - 1 || me.done) return
    const into = me.d - (LEG - ZONE)
    if (into < 0 || me.d < 0) {
      this.pop('Not yet!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.2 })
      return buzz(15)
    }
    me.v = handoff(me.v, into)
    me.leg++
    // The new runner takes the baton where it changed hands: the rest of the zone still has to be run.
    me.d -= LEG
    sfx('pop')
    buzz(10)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.done || this.time < me.wait) continue
      me.v = Math.max(0, me.v - DECAY * me.v * dt)
      me.d += me.v * dt
      if (me.d < LEG) continue
      if (me.leg >= LEGS - 1) {
        me.done = true
        if (!this.over) {
          sfx('cheer')
          this.finish(pl)
        }
        continue
      }
      // Past the zone with the baton still in hand: it drops and the next runner starts from a standstill.
      me.leg++
      me.d = 0
      me.v = 0
      me.wait = this.time + DROP
      sfx('thud')
      buzz(30)
      this.pop('Dropped the baton!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.5 })
    }
  }

  draw(ctx) {
    const top = 60, len = this.H - 120, race = LEGS * LEG, at = m => top + (len * (m.leg * LEG + m.d)) / race
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const [k, who, col] of [[0, me, pl], [1, this.p[1 - pl], 1 - pl]]) {
        const x = this.W / 2 + (k ? 60 : -60), l0 = this.sp(x, top, pl), l1 = this.sp(x, top + len, pl)
        seg(ctx, l0.x, l0.y, l1.x, l1.y, 'rgba(201,119,74,0.55)', 40)
        // The three exchange zones along the whole race.
        for (let g = 1; g < LEGS; g++) {
          const z0 = this.sp(x, top + (len * (g * LEG - ZONE)) / race, pl), z1 = this.sp(x, top + (len * g * LEG) / race, pl)
          seg(ctx, z0.x, z0.y, z1.x, z1.y, 'rgba(255,201,61,0.6)', 40)
        }
        const r = this.sp(x, at(who), pl)
        blob(ctx, r.x, r.y, k ? 11 : 15, PLAYER_COLOR[col], { angle: a })
      }
      const t = this.sp(this.W / 2, 25, pl)
      label(ctx, `Runner ${me.leg + 1} of ${LEGS} · ${Math.round(me.leg * LEG + me.d)} m · ${me.v.toFixed(1)} m/s`, t.x, t.y, 15, { angle: a })
      if (me.leg < LEGS - 1 && me.d > LEG - ZONE && !me.done) {
        const q = this.sp(this.W / 2, 45, pl)
        label(ctx, 'Swipe to pass!', q.x, q.y, 16, { angle: a, fill: C.yellow })
      }
    }
  }
}
