// Pogo Race: your pogo stick bounces on its own. Tap just as it touches down to push off higher; tap in mid-air and
// you wobble and lose height. Higher bounces carry you further. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, circle, disc, label, runner, seg } from '../draw.js'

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
    const s = this.sp(this.W * 0.32, 84, pl)
    this.puff(s.x, s.y, timed ? '#FFF3B0' : '#CDE8B5', timed ? 14 : 8, timed ? 8 : 4)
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
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      // The meadow runs by below the pogo; the way gained by a bounce is covered while it is in the air.
      const me = this.p[pl], h = this.height(me), M = 26, x = this.W * 0.32, y = -92 - h, squash = Math.max(0, 1 - h / 22)
      const run = who => { const air = (2 * who.v) / GRAVITY, k = who.ground >= 0 ? 1 : Math.min(1, (this.time - who.t0) / air); return who.dist - metres(who.v) * (1 - k) * (who.dist > 0 ? 1 : 0) }
      const here = run(me), px = m => x + (m - here) * M
      const left = -this.field.x - 10, right = this.w - this.field.x + 10
      box(ctx, left, -this.H - 6, right - left, this.H - 70, '#A9DDF7')
      disc(ctx, this.W - 52, -this.H + 62, 22, '#FFE27A', 0, false)
      const far = right - left + 80
      for (let k = 0; k < 5; k++) {
        const u = ((((k * 137 - here * M * 0.08) % far) + far) % far) + left - 40, v = -this.H + 44 + ((k * 67) % 120)
        for (const [a, b, r] of [[-17, 3, 11], [0, -5, 16], [18, 3, 12]]) disc(ctx, u + a, v + b, r, '#FFFFFF', 0, false)
        box(ctx, u - 27, v + 2, 56, 12, '#FFFFFF', { r: 6 })
      }
      for (const [slow, base, high, len, c] of [[0.09, 168, 34, 95, '#C3E9C0'], [0.2, 128, 24, 70, '#9BD98A'], [0.45, 108, 14, 40, '#7CC96C']]) {
        ctx.beginPath()
        ctx.moveTo(left, -80)
        for (let u = left; u <= right; u += 10) ctx.lineTo(u, -base - Math.sin((u + here * M * slow) / len) * high)
        ctx.lineTo(right, -80)
        ctx.fillStyle = c
        ctx.fill()
      }
      box(ctx, left, -86, right - left, 30, '#B57A4A', { stroke: C.ink, line: 4, r: 4 })
      box(ctx, left, -84, right - left, 9, '#5FB84E', {})
      for (let m = Math.floor(here / 3) * 3 - 6; px(m) < this.W + 30; m += 3) {
        if (m < 0 || m > FINISH) continue
        const u = px(m)
        if (m % 15 === 0 && m) { seg(ctx, u, -84, u, -114, C.ink, 5); box(ctx, u - 19, -130, 38, 19, C.cream, { stroke: C.ink, line: 3, r: 5 }); label(ctx, `${m}`, u, -120, 13, { fill: C.ink, outline: null, plate: false }) }
        else { seg(ctx, u, -86, u, -98, '#3E9A50', 3); disc(ctx, u, -101, 5, m % 2 ? '#FF8FB1' : '#FFD34D', 2, false) }
      }
      if (px(FINISH) < this.W + 40) { for (const s of [-34, 34]) seg(ctx, px(FINISH) + s, -84, px(FINISH) + s, -190, C.ink, 7); chequers(ctx, px(FINISH), -190, 70) }
      const other = px(run(this.p[1 - pl]))
      if (other > 12 && other < this.W - 12) { ctx.globalAlpha = 0.45; blob(ctx, other, -110 - this.height(this.p[1 - pl]), 15, PLAYER_COLOR[1 - pl]); ctx.globalAlpha = 1 }
      box(ctx, 60, -52, this.W - 120, 9, C.ink, { r: 4 })
      for (const q of [1 - pl, pl]) disc(ctx, 64 + (this.W - 128) * Math.min(1, this.p[q].dist / FINISH), -47.5, q === pl ? 8 : 6, PLAYER_COLOR[q], 2.5, false)
      circle(ctx, x, -80, Math.max(5, 16 - h * 0.05))
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      ctx.save()
      ctx.translate(x, y + 10)
      ctx.scale(1.2, 1.2)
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
