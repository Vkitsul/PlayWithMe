// Long Jump: tap fast to sprint down the runway, then near the board press and hold to set your take-off angle and
// let go to jump. Take off past the board and it is a foul. Three jumps each; the best one counts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const JUMPS = 3, BOARD = 0.62, TAP = 38, HOLD = 0.12, RAISE = 3
/** Runway pixels a second per unit of speed, so the run-up takes a couple of seconds. */
const DRAG = 0.6, MAXV = 420, PACE = 0.35

/** Metres for a jump at speed v (pixels a second) and take-off angle a (radians). */
export const metres = (v, a) => Math.round(((v * v * Math.sin(2 * a)) / 20000) * 10) / 10

export class LongJump extends Scene {
  get hint() { return 'Tap fast to sprint · near the board, press and hold to set the angle, let go to jump · past the board is a foul' }

  build() { this.r = PLAYERS.map(() => ({ jump: 0, best: 0, x: 30, v: 0, press: null, fly: null, wait: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    for (const pl of PLAYERS) {
      const a = this.sp(10, 90, pl), b = this.sp(this.W * BOARD, 90, pl)
      box(ctx, Math.min(a.x, b.x), Math.min(a.y, b.y) - 10, Math.abs(b.x - a.x), 20, '#C9573C', { r: 4 })
      const pit = this.sp(this.W * BOARD + 6, 90, pl), end = this.sp(this.W - 10, 90, pl)
      box(ctx, Math.min(pit.x, end.x), pit.y - 14, Math.abs(end.x - pit.x), 28, '#F2D27A', { stroke: C.ink, line: 3, r: 8 })
      const bd = this.sp(this.W * BOARD, 90, pl)
      box(ctx, bd.x - 3, bd.y - 12, 6, 24, '#FFFDF7', { stroke: C.ink, line: 2 })
    }
  }

  angleOf(me) { return me.press ? Math.min(Math.PI / 3, Math.max(0, this.time - me.press.t - HOLD) * RAISE) : 0 }

  touchDown(id, x, y, pl) {
    const me = this.r[pl]
    if (!this.live || this.over || me.fly || me.jump >= JUMPS || this.time < me.wait) return
    me.v = Math.min(MAXV, me.v + TAP)
    me.press = { id, t: this.time }
    sfx('tick')
  }

  touchUp(id) {
    for (const [pl, me] of this.r.entries()) {
      if (me.press?.id !== id) continue
      const held = this.time - me.press.t, a = this.angleOf(me)
      me.press = null
      if (held >= HOLD && a > 0) this.jump(pl, a)
    }
  }

  jump(pl, a) {
    const me = this.r[pl], foul = me.x > this.W * BOARD + 4, m = foul ? 0 : metres(me.v, a)
    me.fly = { t0: this.time, m, foul, a }
    sfx('shoot')
    this.after(1.1, () => {
      me.best = Math.max(me.best, m)
      me.jump++
      sfx(foul ? 'splat' : 'cheer')
      buzz(foul ? 30 : 10)
      this.pop(foul ? 'Foul!' : `${m.toFixed(1)} m`, { players: [pl], size: 28, color: foul ? '#FFB3BB' : C.yellow, hold: 0.4, at: { x: this.W / 2, y: 180 } })
      Object.assign(me, { x: 30, v: 0, fly: null, press: null, wait: this.time + 0.8 })
      if (this.over || this.r.some(q => q.jump < JUMPS)) return
      const [x, y] = this.r.map(q => q.best)
      this.finish(x === y ? null : x > y ? 0 : 1)
    })
  }

  tick(dt) {
    for (const [pl, me] of this.r.entries()) {
      if (me.fly || me.jump >= JUMPS) continue
      me.x += me.v * PACE * dt
      me.v *= Math.exp(-DRAG * dt)
      // Running off the end of the runway without jumping is a foul too.
      if (me.x > this.W * BOARD + 30) this.jump(pl, 0.3)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.r[pl], ang = this.angle(pl)
      let x = me.x, y = 110
      if (me.fly) {
        const f = Math.min(1, (this.time - me.fly.t0) / 1.1)
        x = me.x + (me.fly.foul ? 20 : Math.min(this.W - me.x - 20, me.fly.m * 14)) * f
        y = 110 + Math.sin(f * Math.PI) * 120 * Math.sin(me.fly.a + 0.2)
      }
      const p = this.sp(x, y, pl)
      blob(ctx, p.x, p.y, 16, PLAYER_COLOR[pl], { angle: ang, mood: me.fly?.foul ? 'wow' : 'happy' })
      const a = this.angleOf(me)
      if (a > 0) {
        const t = this.sp(x + Math.cos(a) * 50, y + Math.sin(a) * 50, pl)
        label(ctx, '•', t.x, t.y, 22, { fill: C.yellow })
        const s2 = this.sp(this.W / 2, 220, pl)
        label(ctx, `${Math.round((a * 180) / Math.PI)}°`, s2.x, s2.y, 22, { angle: ang, fill: C.yellow })
      }
      const sp = this.sp(this.W / 2, 160, pl)
      box(ctx, sp.x - 60, sp.y - 5, 120, 10, 'rgba(36,33,59,0.4)', { r: 5 })
      box(ctx, sp.x - 60, sp.y - 5, (120 * me.v) / MAXV, 10, PLAYER_COLOR[pl], { r: 5 })
      const s = this.sp(this.W / 2, 34, pl)
      label(ctx, `Jump ${Math.min(JUMPS, me.jump + 1)} of ${JUMPS} · best ${me.best.toFixed(1)} m`, s.x, s.y, 16, { angle: ang, fill: C.white })
    }
  }
}
