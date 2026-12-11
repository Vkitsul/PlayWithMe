// Speed Skating: push with taps on the left and right of your half, in turn. A push lands best when the last glide is
// just running out, so find the rhythm: too soon is a weak push, too late and you have slowed down. Same side twice
// wobbles. 500 metres; first over the line wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const DIST = 500, BEST = 0.5, SPREAD = 0.22, KICK = 2.2, DRAG = 0.09, START = 0.4

/** How much of a push counts when it comes `gap` seconds after the last one: 1 in the sweet spot, less either side. */
export const push = gap => Math.max(0.15, Math.exp(-(((gap - BEST) / SPREAD) ** 2)))

export class SpeedSkating extends Scene {
  get hint() { return 'Tap left, right, left… to skate · push as each glide runs out, not faster · same side twice wobbles · 500 m' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, v: 0, last: null, at: -9, q: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1
    if (side === me.last) {
      me.v *= 0.8
      sfx('thud')
      return buzz(15)
    }
    // The first strides from a standstill always count a little.
    me.q = me.v < 2 ? START : push(this.time - me.at)
    me.v += KICK * me.q
    me.last = side
    me.at = this.time
    sfx('tick')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.v = Math.max(0, me.v - DRAG * me.v * me.v * dt * 0.1 - 0.4 * dt)
      me.d += me.v * dt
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
      // Both lanes, side by side, with the finish at the far end.
      for (const [k, who] of [[0, me], [1, them]]) {
        const x = this.W / 2 + (k ? 50 : -50), y = 60 + (who.d / DIST) * (this.H - 120)
        const l0 = this.sp(x, 50, pl), l1 = this.sp(x, this.H - 50, pl)
        seg(ctx, l0.x, l0.y, l1.x, l1.y, 'rgba(120,170,220,0.5)', 34)
        const s = this.sp(x, y, pl)
        blob(ctx, s.x, s.y, k ? 10 : 14, PLAYER_COLOR[k ? 1 - pl : pl], { angle: a })
      }
      const f0 = this.sp(this.W / 2 - 80, this.H - 50, pl), f1 = this.sp(this.W / 2 + 80, this.H - 50, pl)
      seg(ctx, f0.x, f0.y, f1.x, f1.y, C.ink, 4)
      // How good the last push was.
      const g = this.sp(this.W / 2, 25, pl)
      box(ctx, g.x - 60, g.y - 6, 120, 12, 'rgba(36,33,59,0.4)', { r: 6 })
      box(ctx, g.x - 60, g.y - 6, 120 * me.q, 12, me.q > 0.7 ? '#9BD37E' : '#FFC93D', { r: 6 })
      const t = this.sp(this.W / 2, 45, pl)
      label(ctx, `${Math.round(me.d)} m · ${Math.round(me.v * 3.6)} km/h`, t.x, t.y, 15, { angle: a })
    }
  }
}
