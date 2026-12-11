// Marathon: hold to run fast, let go to cruise. Running fast burns energy, cruising brings it back slowly, and with
// none left you can only walk until you get some back. Tap the water cup as you pass a drink station for a boost.
// 42 kilometres; first to finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const DIST = 42, FAST = 1.35, CRUISE = 0.85, WALK = 0.4, BURN = 11, REST = 4, RECOVER = 8, BACK = 30, CUPS = [10, 20, 30, 40], CUP = 0.8, DRINK = 30

/** Speed and energy change per second for a runner who is holding (`fast`) or walking (`tired`). */
export const pace = (fast, tired) => (tired ? { v: WALK, e: RECOVER } : fast ? { v: FAST, e: -BURN } : { v: CRUISE, e: REST })

export class Marathon extends Scene {
  get hint() { return 'Hold to run fast, let go to cruise · out of energy you walk · tap the cup at each drink station · 42 km' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, e: 100, held: 0, tired: false, drunk: new Set() })) }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  cupNear(me) { return CUPS.find(c => Math.abs(me.d - c) < CUP && !me.drunk.has(c)) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), c = this.cupNear(me)
    // A tap on the cup drinks; anywhere else is the run button.
    if (c !== undefined && Math.hypot(l.x - (this.W - 70), l.y - 200) < 55) {
      me.drunk.add(c)
      me.e = Math.min(100, me.e + DRINK)
      me.tired = false
      sfx('splash')
      return buzz(10)
    }
    me.held++
  }

  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], { v, e } = pace(me.held > 0, me.tired)
      me.d += v * dt
      me.e = Math.max(0, Math.min(100, me.e + e * dt))
      if (me.e <= 0 && !me.tired) {
        me.tired = true
        sfx('thud')
        this.pop('Out of energy!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.4 })
      } else if (me.tired && me.e >= BACK) me.tired = false
      if (me.d >= DIST && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), them = this.p[1 - pl]
      const bar = this.sp(this.W / 2, 90, pl)
      box(ctx, bar.x - 150, bar.y - 8, 300, 16, 'rgba(36,33,59,0.35)', { r: 8 })
      for (const c of CUPS) {
        const q = this.sp(this.W / 2 - 150 + (300 * c) / DIST, 90, pl)
        disc(ctx, q.x, q.y, 5, '#4FB4FF', 0, false)
      }
      const mine = this.sp(this.W / 2 - 150 + (300 * Math.min(me.d, DIST)) / DIST, 90, pl), theirs = this.sp(this.W / 2 - 150 + (300 * Math.min(them.d, DIST)) / DIST, 112, pl)
      blob(ctx, mine.x, mine.y, 12, PLAYER_COLOR[pl], { angle: a })
      blob(ctx, theirs.x, theirs.y, 8, PLAYER_COLOR[1 - pl], { angle: a })
      const en = this.sp(this.W / 2, 150, pl)
      box(ctx, en.x - 90, en.y - 8, 180, 16, 'rgba(36,33,59,0.4)', { r: 8 })
      box(ctx, en.x - 90, en.y - 8, 1.8 * me.e, 16, me.tired ? '#E0364F' : me.e > 30 ? '#9BD37E' : '#FFC93D', { r: 8 })
      if (this.cupNear(me) !== undefined) {
        const c = this.sp(this.W - 70, 200, pl)
        disc(ctx, c.x, c.y, 34, '#BFE6FF', 3)
        label(ctx, 'Drink!', c.x, c.y, 14, { angle: a, fill: C.ink, outline: null })
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `${me.d.toFixed(1)} km of ${DIST}${me.tired ? ' · walking' : me.held ? ' · running fast' : ' · cruising'}`, t.x, t.y, 15, { angle: a })
    }
  }
}
