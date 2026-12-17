// Pogo Race: your pogo stick bounces on its own. Tap just as it touches down to push off higher; tap in mid-air and
// you wobble and lose height. Higher bounces carry you further. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, circle, label, runner, seg } from '../draw.js'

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
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const at = who => 40 + (this.W - 80) * Math.min(1, who.dist / FINISH), me = this.p[pl], x = at(me), h = this.height(me), y = -70 - h, squash = Math.max(0, 1 - h / 22)
      box(ctx, 12, -64, this.W - 24, 22, '#B57A4A', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, 15, -62, this.W - 30, 8, '#7CC85A', { r: 4 })
      for (let m = 30; m < FINISH; m += 30) seg(ctx, 40 + ((this.W - 80) * m) / FINISH, -62, 40 + ((this.W - 80) * m) / FINISH, -54, C.white, 3)
      seg(ctx, this.W - 40, -62, this.W - 40, -116, C.ink, 5)
      chequers(ctx, this.W - 24, -106, 32)
      blob(ctx, at(this.p[1 - pl]), -52, 9, PLAYER_COLOR[1 - pl])
      circle(ctx, x, -60, Math.max(5, 16 - h * 0.05))
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      ctx.save()
      ctx.translate(x, y + 10)
      ctx.rotate(me.fumble ? Math.sin(this.time * 25) * 0.25 : 0)
      // The stick: a spring that squeezes on the ground, foot pegs and a handlebar.
      const low = -30 + squash * 9
      seg(ctx, 0, 0, 0, low - 34, C.ink, 9)
      seg(ctx, 0, 0, 0, low - 34, '#C9D2DE', 4)
      ctx.beginPath()
      for (let i = 0; i <= 6; i++) ctx.lineTo(i % 2 ? 7 : -7, -3 + ((low + 3) * i) / 6)
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      // Green: push off now.
      ctx.strokeStyle = me.ground >= 0 || me.t0 + (2 * me.v) / GRAVITY - this.time < WINDOW ? '#9BE37E' : C.yellow
      ctx.stroke()
      for (const [w, col] of [[10, C.ink], [5, '#FF8F3A']]) {
        seg(ctx, -15, low, 15, low, col, w)
        seg(ctx, -22, low - 40, 22, low - 40, col, w)
      }
      runner(ctx, 0, low - 28 + squash * 4, 20, PLAYER_COLOR[pl], { stride: 0, mood: me.fumble ? 'wow' : 'happy' })
      ctx.restore()
      label(ctx, `${Math.floor(me.dist)} m of ${FINISH} · them ${Math.floor(this.p[1 - pl].dist)} m`, this.W / 2, -24, 16)
    })
  }
}
