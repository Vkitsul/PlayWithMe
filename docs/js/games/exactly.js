// Exactly: tap just as many times as the number says, as fast as you dare, then wait. Nobody counts for you. One too many or
// too few and you start that number again. The same numbers for both. First to finish five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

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
      const b = this.sp(this.W / 2, 150, pl), t = this.sp(this.W / 2, 34, pl)
      disc(ctx, b.x, b.y, 78, '#3B3654', 6)
      // A big buzzer in a striped ring, with a face that jumps at every tap.
      for (let k = 0; k < 16; k++) {
        ctx.beginPath()
        ctx.arc(b.x, b.y, 69, (k * Math.PI) / 8, ((k + 1) * Math.PI) / 8)
        ctx.lineWidth = 11
        ctx.strokeStyle = k % 2 ? C.yellow : '#3B3654'
        ctx.stroke()
      }
      blob(ctx, b.x, b.y - (hot ? 0 : pl ? -4 : 4), hot ? 54 : 60, hot ? '#C93A48' : PLAYER_COLOR[pl], { angle: a, mood: hot ? 'wow' : me.said && this.time - me.at < 1.6 ? 'sad' : 'happy' })
      if (on) this.facing(ctx, this.W / 2, 282, pl, () => {
        box(ctx, -52, -37, 104, 74, C.cream, { stroke: C.ink, line: 5, r: 18 })
        box(ctx, -44, -29, 88, 58, '#3B3654', { stroke: C.ink, line: 3, r: 12 })
        label(ctx, `${this.all[me.k]}`, 0, 1, 50, { fill: C.yellow, plate: false })
      })
      for (let k = 0; k < GOAL; k++) { const q = this.sp(this.W / 2 - 110, 250 + k * 16, pl); disc(ctx, q.x, q.y, 6, k < me.k ? C.yellow : 'rgba(255,255,255,0.6)', 2.5, false) }
      if (me.said && this.time - me.at < 1.6) { const s = this.sp(this.W / 2 + 120, 288, pl); label(ctx, `You did ${me.said}`, s.x, s.y, 18, { angle: a }) }
      label(ctx, `Number ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
