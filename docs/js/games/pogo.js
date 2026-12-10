// Pogo Race: your pogo stick bounces on its own. Tap just as it touches down to push off higher; tap in mid-air and
// you wobble and lose height. Higher bounces carry you further. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const FINISH = 150, WINDOW = 0.14, GRAVITY = 1200, MIN = 320, MAX = 720

/** The next take-off speed after a landing: a well-timed push, a mid-air fumble, or neither. */
export const bounce = (v, timed, fumbled) => Math.max(MIN, Math.min(MAX, timed ? v * 1.14 : fumbled ? v * 0.85 : v * 0.94))
/** Metres won by a bounce at take-off speed v. */
export const metres = v => (v * v) / 40000

export class PogoRace extends Scene {
  get hint() { return 'Tap just as your pogo lands to bounce higher · tapping in mid-air wobbles you · first to the finish' }

  build() { this.p = PLAYERS.map(() => ({ v: MIN, t0: 0, dist: 0, tap: -9, fumble: false, ground: -1 })) }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  height(me) {
    const t = this.time - me.t0
    return Math.max(0, me.v * t - 0.5 * GRAVITY * t * t)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    if (me.ground >= 0) return this.launch(pl, true)
    const air = 2 * me.v / GRAVITY, left = me.t0 + air - this.time
    if (left > WINDOW) me.fumble = true
    me.tap = this.time
  }

  launch(pl, timed) {
    const me = this.p[pl], v = bounce(me.v, timed, me.fumble)
    me.dist += metres(v)
    Object.assign(me, { v, t0: this.time, fumble: false, ground: -1, tap: -9 })
    sfx(timed ? 'pop' : 'tap')
    if (timed) buzz(6)
    if (me.dist >= FINISH && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!this.live || this.over) continue
      if (me.ground < 0 && this.time - me.t0 >= 2 * me.v / GRAVITY) {
        // Touchdown: a tap just before counts as timed; otherwise wait a moment for one.
        if (this.time - me.tap < WINDOW) this.launch(pl, true)
        else me.ground = this.time
      } else if (me.ground >= 0 && this.time - me.ground > WINDOW) this.launch(pl, false)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), share = Math.min(1, me.dist / FINISH), x = 40 + (this.W - 80) * share, y = 70 + this.height(me)
      const g1 = this.sp(20, 60, pl), g2 = this.sp(this.W - 20, 60, pl), fin = this.sp(this.W - 40, 90, pl)
      seg(ctx, g1.x, g1.y, g2.x, g2.y, '#8A5230', 5)
      label(ctx, '🏁', fin.x, fin.y, 24, { outline: null })
      const foot = this.sp(x, y - 10, pl), top = this.sp(x, y + 30, pl), body = this.sp(x, y + 48, pl)
      seg(ctx, foot.x, foot.y, top.x, top.y, C.ink, 5)
      box(ctx, top.x - 12, top.y - 2, 24, 4, C.ink, { r: 2 })
      blob(ctx, body.x, body.y, 18, PLAYER_COLOR[pl], { angle: a + (me.fumble ? Math.sin(this.time * 25) * 0.3 : 0), mood: me.fumble ? 'wow' : 'happy' })
      const s = this.sp(this.W / 2, 24, pl)
      label(ctx, `${Math.floor(me.dist)} / ${FINISH} m`, s.x, s.y, 18, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}
