// Exactly: tap just as many times as the number says, as fast as you dare, then wait. Nobody counts for you. One too many or
// too few and you start that number again. The same numbers for both. First to finish five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const GOAL = 5, PAUSE = 0.9

/** Five numbers, every one a little higher up than the last. */
export const numbers = (random = Math.random) => Array.from({ length: GOAL }, (_, i) => 6 + 3 * i + Math.floor(random() * 4))

export class Exactly extends Scene {
  get hint() { return 'Tap exactly that many times, then wait · first to finish five numbers' }

  build() {
    this.all = numbers()
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, last: 0, said: null, at: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'carnival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.at < 0.5) return
    me.n++
    me.last = this.time
    sfx('tick')
    buzz(4)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.over || !me.n || this.time - me.last < PAUSE) continue
      const right = me.n === this.all[me.k]
      Object.assign(me, { said: right ? null : me.n, at: this.time, n: 0 })
      sfx(right ? 'cheer' : 'splat')
      if (!right) { buzz(25); continue }
      if (me.k === GOAL - 1) return this.finish(pl)
      me.k++
      this.pop('Exactly!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, hot = this.time - me.last < 0.08 && me.n
      const b = this.sp(this.W / 2, 150, pl), w = this.sp(this.W / 2, 288, pl), t = this.sp(this.W / 2, 34, pl)
      disc(ctx, b.x, b.y, 78, '#3B3654', 6)
      disc(ctx, b.x, b.y, hot ? 56 : 62, hot ? '#C93A48' : '#FF5A5A', 6)
      label(ctx, 'Tap', b.x, b.y, 26, { angle: a })
      if (on) label(ctx, `${this.all[me.k]}`, w.x, w.y, 76, { angle: a, fill: C.yellow })
      if (me.said && this.time - me.at < 1.6) { const s = this.sp(this.W / 2 + 120, 288, pl); label(ctx, `You did ${me.said}`, s.x, s.y, 18, { angle: a }) }
      label(ctx, `Number ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
