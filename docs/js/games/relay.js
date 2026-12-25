// Relay: four runners each, 100 metres a leg. Tap fast to run. In the last 20 metres of a leg, swipe to pass the
// baton: the later in the zone, the faster the next runner starts, but miss the zone and the baton drops. First team
// home wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, chequers, fans, label, road, runner, seg } from '../draw.js'

export const LEGS = 4, LEG = 100, ZONE = 20, KICK = 0.5, DECAY = 0.45, MAXV = 11, DROP = 1.5, SWIPE = 50

/** Starting speed of the next runner for a pass at speed v, `into` metres into the zone. */
export const handoff = (v, into) => v * (0.3 + 0.7 * Math.min(1, into / ZONE))

export class Relay extends Scene {
  get hint() { return 'Tap fast to run · in the last 20 m of each leg, swipe to pass the baton · late passes are faster, too late drops it' }

  build() { this.p = PLAYERS.map(() => ({ leg: 0, d: 0, v: 0, wait: 0, swipe: null, done: false })) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    // Benches for the supporters on both sides of the hall.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      for (const x of [-138, 128]) box(ctx, x - 15, -this.H + 34, 30, this.H - 158, '#B5743F', { stroke: C.ink, line: 3, r: 7 })
    })
  }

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
    const top = 78, len = this.H - 120, race = LEGS * LEG, at = m => top + (len * (m.leg * LEG + m.d)) / race
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], zone = me.leg < LEGS - 1 && me.d > LEG - ZONE && !me.done
      const seats = []
      for (let y = 144; y < this.H - 42; y += 24) seats.push([-138, -y], [128, -y])
      fans(ctx, seats, this.time, Math.min(1, me.v / MAXV), 10)
      for (const [x, w, r, who, col] of [[-62, 88, 19, me, pl], [62, 64, 13, this.p[1 - pl], 1 - pl]]) {
        road(ctx, x - w / 2, -top - len - 14, w, len + 30, '#D9744F', { lanes: 0 })
        for (let g = 1; g < LEGS; g++) {
          const y0 = -top - (len * g * LEG) / race, h = (len * ZONE) / race
          ctx.fillStyle = g === who.leg + 1 && who === me && zone ? '#FFE27A' : 'rgba(255,201,61,0.65)'
          ctx.fillRect(x - w / 2 + 2, y0, w - 4, h)
          // The next runner waits at the start of the zone, already jogging when the baton comes near.
          if (g > who.leg) runner(ctx, x + w * 0.24, y0 + h, r * 0.72, PLAYER_COLOR[col], { stride: g === who.leg + 1 && who.d > LEG - 2 * ZONE ? this.time * 14 : 0 })
        }
        chequers(ctx, x, -top - len, w - 5)
        const y = -at(who), s = (who.leg * LEG + who.d) * 0.9
        runner(ctx, x - w * 0.14, y, r, PLAYER_COLOR[col], { stride: s, mood: this.time < who.wait ? 'sad' : 'happy' })
        const hand = y + r * (0.12 - Math.sin(s) * 0.5)
        seg(ctx, x - w * 0.14 + r * 1.1, hand + r * 0.3, x - w * 0.14 + r * 1.1, hand - r * 0.6, C.ink, r * 0.42)
        seg(ctx, x - w * 0.14 + r * 1.1, hand + r * 0.3, x - w * 0.14 + r * 1.1, hand - r * 0.6, C.yellow, r * 0.2)
      }
      if (zone) label(ctx, 'Swipe to pass!', 0, -46, 20 + Math.sin(this.time * 12), { fill: C.yellow })
      label(ctx, `Runner ${me.leg + 1} of ${LEGS} · ${Math.round(me.leg * LEG + me.d)} m · ${me.v.toFixed(1)} m/s`, 0, -20, 15)
    })
  }
}
