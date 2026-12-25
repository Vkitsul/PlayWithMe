// Long Jump: tap fast to sprint down the runway, then near the board press and hold to set your take-off angle and
// let go to jump. Take off past the board and it is a foul. Three jumps each; the best one counts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, runner, seg } from '../draw.js'

export const JUMPS = 3, BOARD = 0.62, TAP = 38, HOLD = 0.12, RAISE = 3
/** Runway pixels a second per unit of speed, so the run-up takes a couple of seconds. */
const DRAG = 0.6, MAXV = 420, PACE = 0.35

/** Metres for a jump at speed v (pixels a second) and take-off angle a (radians). */
export const metres = (v, a) => Math.round(((v * v * Math.sin(2 * a)) / 20000) * 10) / 10

export class LongJump extends Scene {
  get hint() { return 'Tap fast to sprint · near the board, press and hold to set the angle, let go to jump · past the board is a foul' }

  build() { this.r = PLAYERS.map(() => ({ jump: 0, best: 0, x: 30, v: 0, press: null, fly: null, wait: 0, marks: [], step: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 74)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const b = this.W * BOARD
      box(ctx, -this.field.x - 6, -90, this.w + 12, 34, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (let x = -14; x < b - 30; x += 40) seg(ctx, x, -73, x + 20, -73, 'rgba(255,255,255,0.6)', 3)
      box(ctx, b + 6, -90, this.w - this.field.x - b, 34, '#F2D27A', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, b - 5, -94, 10, 40, C.white, { stroke: C.ink, line: 3, r: 3 })
    })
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
    const s = this.sp(me.x, 88, pl)
    this.puff(s.x, s.y, '#FFD9C2', 14, 8)
    sfx('shoot')
    this.after(0.85, () => {
      // Down in the sand: a spray, and a flag where it counts.
      if (foul) return
      const x = me.x + Math.min(this.W - me.x - 20, m * 14), s = this.sp(x, 90, pl)
      me.marks.push(x)
      this.confetti(s.x, s.y, ['#F2D27A', '#E3B95A', '#FFF0C0'], 26)
      sfx('thud')
    })
    this.after(1.3, () => {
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
      if (me.v > 120 && (me.step += me.v * PACE * dt) > 26) { me.step = 0; const s = this.sp(me.x - 8, 90, pl); this.puff(s.x, s.y, '#F0B49C', 6, 2) }
      // Running off the end of the runway without jumping is a foul too.
      if (me.x > this.W * BOARD + 30) this.jump(pl, 0.3)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.r[pl], f = me.fly ? Math.min(1, (this.time - me.fly.t0) / 0.85) : 0, a = this.angleOf(me)
      let x = me.x, y = 110
      if (me.fly) {
        x = me.x + (me.fly.foul ? 20 : Math.min(this.W - me.x - 20, me.fly.m * 14)) * f
        y = 110 + 4 * f * (1 - f) * 150 * Math.sin(me.fly.a + 0.2)
      }
      for (const m of me.marks) { box(ctx, m - 9, -80, 18, 7, '#D0A548', { r: 3 }); seg(ctx, m, -78, m, -102, C.ink, 3.5); box(ctx, m, -103, 15, 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 2 }) }
      // Streaks behind a fast runner, and the shadow of one in the air.
      if (!me.fly && me.v > 200) for (let k = 0; k < 4; k++) seg(ctx, x - 30 - ((k * 17 + this.time * 200) % 40), -y + 14 - k * 9, x - 48 - ((k * 17 + this.time * 200) % 40), -y + 14 - k * 9, 'rgba(255,255,255,0.7)', 3)
      ctx.beginPath()
      ctx.ellipse(x, -88, Math.max(8, 20 - (y - 110) * 0.09), 5, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      // The arrow rises while the press is held.
      if (a > 0) {
        for (const [w, col] of [[12, C.ink], [6, C.yellow]]) seg(ctx, x + Math.cos(a) * 26, -y - Math.sin(a) * 26, x + Math.cos(a) * 66, -y - Math.sin(a) * 66, col, w)
        label(ctx, `${Math.round((a * 180) / Math.PI)}°`, x + Math.cos(a) * 92, -y - Math.sin(a) * 88, 20, { fill: C.yellow })
      }
      runner(ctx, x, -y, 21, PLAYER_COLOR[pl], { angle: me.fly ? (f < 1 ? 0.35 - f * 1.15 : Math.sin((this.time - me.fly.t0 - 0.85) * 20) * 0.15 - 0.3) : Math.min(0.2, me.v / 1200), stride: me.fly ? Math.PI / 2 + Math.sin(f * Math.PI * 3) * 0.9 : x / 9, mood: me.fly?.foul ? 'sad' : 'happy' })
      if (me.fly && f > 0.96 && !me.fly.foul) for (let i = -2; i <= 2; i++) {
        circle(ctx, x + i * 9, -92 - (3 - Math.abs(i)) * 5, 4)
        ctx.fillStyle = '#F2D27A'
        ctx.fill()
      }
      box(ctx, this.W / 2 - 80, -194, 160, 18, C.ink, { r: 9 })
      if (me.v > 0.05 * MAXV) box(ctx, this.W / 2 - 77, -191, (154 * me.v) / MAXV, 12, me.v > MAXV * 0.8 ? '#9BE37E' : '#FFC93D', { r: 6 })
      label(ctx, 'Speed', this.W / 2, -206, 14)
      label(ctx, `Jump ${Math.min(JUMPS, me.jump + 1)} of ${JUMPS} · best ${me.best.toFixed(1)} m · them ${this.r[1 - pl].best.toFixed(1)} m`, this.W / 2, -34, 15)
    })
  }
}
