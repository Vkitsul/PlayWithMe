// Race Walk: tap left, right, left, right to walk; every step is the same length, so rhythm is speed. But walkers
// may not run: two steps closer than a fifth of a second is a warning and the step does not count. Three warnings
// and you are out. First over 100 metres wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const DIST = 100, STEP = 0.9, QUICK = 0.2, CARDS = 3

/** What a step does: 'step', 'same' (the same foot again) or 'run' (too soon after the last). */
export const judge = (gap, same) => (gap < QUICK ? 'run' : same ? 'same' : 'step')

export class RaceWalk extends Scene {
  get hint() { return 'Tap left and right in turn to walk · faster than five steps a second is running: three warnings and you are out' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, last: -9, side: 0, cards: 0, shown: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.cards >= CARDS) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1, what = judge(this.time - me.last, side === me.side)
    me.last = this.time
    if (what === 'run') {
      me.cards++
      sfx('thud')
      buzz(40)
      this.pop(me.cards >= CARDS ? 'Out for running!' : `Warning ${me.cards}: no running!`, { players: [pl], size: 26, color: '#FFB3BB', hold: 0.5 })
      if (me.cards >= CARDS) this.finish(1 - pl)
      return
    }
    if (what === 'same') return sfx('tick')
    me.side = side
    me.d += STEP
    sfx('tap')
    if (me.d >= DIST && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  tick(dt) {
    for (const me of this.p) me.shown += (me.d - me.shown) * Math.min(1, dt * 10)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const [k, who, col] of [[0, me, pl], [1, this.p[1 - pl], 1 - pl]]) {
        const x = this.W / 2 + (k ? 70 : -70), p = this.sp(x, 60 + (300 * Math.min(who.shown, DIST)) / DIST, pl), e = this.sp(x, 370, pl)
        seg(ctx, e.x - 40, e.y, e.x + 40, e.y, C.white, 5)
        blob(ctx, p.x + Math.sin(who.shown * 3) * 3, p.y, k ? 12 : 17, PLAYER_COLOR[col], { angle: a, mood: who.cards ? 'sad' : undefined })
      }
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${Math.floor(me.d)} m of ${DIST} · warnings ${me.cards} of ${CARDS}`, l.x, l.y, 15, { angle: a, fill: me.cards ? '#FFB3BB' : C.white })
    }
  }
}
