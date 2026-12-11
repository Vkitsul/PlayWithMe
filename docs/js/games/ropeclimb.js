// Rope Climb: tap the left and right sides of your half in turn, hand over hand, to climb. Tapping the same side
// twice slips you back down. First to the top of the rope wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const TOP = 40, STEP = 1, SLIP = 2.5

/** Height after a grab with `hand` (0 left, 1 right) when the last one was `last`. */
export const climb = (h, hand, last) => (hand === last ? Math.max(0, h - SLIP) : h + STEP)

export class RopeClimb extends Scene {
  get hint() { return 'Tap left, right, left, right to climb · the same side twice slips you down · first to the top' }

  build() { this.p = PLAYERS.map(() => ({ h: 0, last: null, slip: -9 })) }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const hand = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1, same = hand === me.last
    me.h = climb(me.h, hand, me.last)
    me.last = hand
    if (same) {
      me.slip = this.time
      sfx('thud')
      buzz(25)
    } else sfx('tick')
    if (me.h >= TOP) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), top = this.H - 30, bot = 60
      const r1 = this.sp(this.W / 2, bot, pl), r2 = this.sp(this.W / 2, top, pl)
      seg(ctx, r1.x, r1.y, r2.x, r2.y, '#C98A4A', 10)
      const y = bot + 30 + (me.h / TOP) * (top - bot - 60), p = this.sp(this.W / 2 + (me.last ? 6 : -6), y, pl)
      blob(ctx, p.x, p.y, 24, PLAYER_COLOR[pl], { angle: a, mood: this.time - me.slip < 0.4 ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2 - 110, 34, pl)
      label(ctx, `${Math.floor((me.h / TOP) * 100)}%`, t.x, t.y, 22, { angle: a })
      for (const [hand, lx] of [[0, 60], [1, this.W - 60]]) {
        const q = this.sp(lx, 120, pl)
        label(ctx, hand ? 'R' : 'L', q.x, q.y, 30, { angle: a, alpha: me.last === hand ? 0.3 : 0.9, fill: C.white })
      }
    }
  }
}
